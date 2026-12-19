import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import type { Evento } from "@/lib/tipos";
import type { Prisma } from "@/prisma/generated/client";

type SinLoQuePoneLaCola<T> = T extends unknown ? Omit<T, "id" | "creadoEn"> : never;
export type EventoNuevo = SinLoQuePoneLaCola<Evento>;

/**
 * Deja un evento en la cola. Es lo único que hacen la web y el reloj para despertar al
 * agente: el proceso de fondo lo toma después. Con `clave`, el mismo evento no entra dos veces.
 */
export function encolar(
  base: Prisma.TransactionClient | typeof db,
  { tipo, obraId, porCuentaDe, ...datos }: EventoNuevo,
  clave?: string,
) {
  return base.evento.create({
    data: {
      tipo,
      obraId,
      porCuentaDeRol: porCuentaDe.rol,
      porCuentaDeEmpresaId: porCuentaDe.empresaId,
      datos,
      clave,
    },
  });
}

/**
 * La clave del envío de un formulario que sube archivos. La página pone un campo oculto
 * `envio` con un identificador nuevo cada vez que se dibuja: dos clics en el mismo botón
 * mandan el mismo, y el segundo no vuelve a guardar los documentos ni a despertar al agente.
 */
export function claveDeEnvio(datos: FormData): string | undefined {
  const envio = datos.get("envio");
  return typeof envio === "string" && /^[0-9a-f-]{36}$/i.test(envio) ? `envio:${envio}` : undefined;
}

/** Si ese envío ya dejó su evento. */
export async function yaLlego(clave: string | undefined): Promise<boolean> {
  return clave != null && (await db.evento.count({ where: { clave } })) > 0;
}

const SIN_TERMINAR = ["fallido", "tope_de_vueltas"] as const;

/** La última vez que se le pidió al agente revisar documentos de esta asignación, y cómo terminó. */
export async function ultimaRevision(obraId: string, asignacionId: string) {
  const evento = await db.evento.findFirst({
    where: {
      obraId,
      tipo: "documentos_recibidos",
      datos: { path: ["documentos"], array_contains: [{ asignacionId }] },
    },
    orderBy: { creadoEn: "desc" },
    select: { id: true, estado: true },
  });
  return evento && { id: evento.id, noTermino: (SIN_TERMINAR as readonly string[]).includes(evento.estado) };
}

/**
 * Devuelve a la cola un evento que el agente no pudo terminar. Es el mismo evento, no uno
 * nuevo: lo que ya se avisó con él no se avisa otra vez.
 */
export async function reintentar(eventoId: string): Promise<boolean> {
  const { count } = await db.evento.updateMany({
    where: { id: eventoId, estado: { in: [...SIN_TERMINAR] } },
    data: { estado: "pendiente", intentos: 0, error: null, disponibleEn: new Date(), terminadoEn: null },
  });
  return count > 0;
}

const TRABAJO: Record<string, string> = {
  contrato_marco_recibido: "Leer un contrato marco",
  documentos_recibidos: "Revisar los documentos de un trabajador",
  ficha_diaria_recibida: "Cruzar la ficha del día",
  asistencia_recibida: "Cruzar la asistencia del día",
  cierre_de_mes_recibido: "Revisar el cierre de mes",
  plazo_vencido: "Revisar un plazo vencido",
  resumen_semanal: "Escribir el resumen de la semana",
  mensaje_del_chat: "Responder en el chat de la obra",
};

// Con trabajo esperando hace más que esto y nada en proceso, lo más probable es que el
// proceso de fondo esté detenido.
const ESPERA_NORMAL = 3 * 60 * 1000;

export const PROCESO_DE_FONDO = "proceso-de-fondo";
// El proceso de fondo da su señal cada minuto: con tres sin darla, se lo considera detenido.
const SIN_SENAL = 3 * 60_000;

/**
 * Si el proceso de fondo está tomando la cola. null cuando nunca dio una señal (una base
 * recién creada): ahí no se puede afirmar nada.
 */
export async function procesoDeFondoVivo(): Promise<boolean | null> {
  const latido = await db.latido.findUnique({ where: { id: PROCESO_DE_FONDO } });
  return latido ? Date.now() - latido.vistoEn.getTime() < SIN_SENAL : null;
}

/**
 * Cómo está la cola del agente en las obras que la persona puede ver: cuánto espera, cuánto
 * está en proceso y qué no pudo terminar. El detalle técnico del error no sale de aquí.
 */
export async function estadoDeLaCola(ver: Alcance) {
  const deMisObras = { obra: ver.obras };
  const [vivo, porEstado, masAntiguo, ultimo, sinTerminar] = await Promise.all([
    procesoDeFondoVivo(),
    db.evento.groupBy({ by: ["estado"], where: deMisObras, _count: true }),
    db.evento.findFirst({
      where: { ...deMisObras, estado: "pendiente", disponibleEn: { lte: new Date() } },
      orderBy: { disponibleEn: "asc" },
      select: { disponibleEn: true },
    }),
    db.evento.findFirst({
      where: { ...deMisObras, estado: "terminado" },
      orderBy: { terminadoEn: "desc" },
      select: { terminadoEn: true },
    }),
    db.evento.findMany({
      where: { ...deMisObras, estado: { in: [...SIN_TERMINAR] } },
      orderBy: { creadoEn: "desc" },
      take: 20,
      select: {
        id: true,
        tipo: true,
        estado: true,
        creadoEn: true,
        porCuentaDeEmpresa: { select: { razonSocial: true } },
      },
    }),
  ]);
  const cuantos = (estado: string) => porEstado.find((fila) => fila.estado === estado)?._count ?? 0;
  const trabajando = cuantos("en_proceso");
  return {
    enCola: cuantos("pendiente"),
    trabajando,
    // Con señal de vida se sabe; sin ninguna, se estima por lo que lleva esperando la cola.
    detenida:
      masAntiguo != null &&
      (vivo === false || (vivo === null && trabajando === 0 && Date.now() - masAntiguo.disponibleEn.getTime() > ESPERA_NORMAL)),
    ultimoTerminadoEn: ultimo?.terminadoEn ?? null,
    sinTerminar: sinTerminar.map((evento) => ({
      id: evento.id,
      trabajo: TRABAJO[evento.tipo] ?? "Un trabajo del agente",
      porCuentaDe: evento.porCuentaDeEmpresa.razonSocial,
      llegoAlTope: evento.estado === "tope_de_vueltas",
      creadoEn: evento.creadoEn,
    })),
  };
}
export type EstadoDeLaCola = Awaited<ReturnType<typeof estadoDeLaCola>>;
