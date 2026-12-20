import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, type Quien } from "@/lib/permisos";
import { carpetaDelAviso, fichasDelChat, type CarpetaEnElChat, type RevisionEnElChat } from "./fichas";
import { montosEnRiesgo } from "@/lib/riesgo";
import { semaforoDe, type Color } from "@/lib/semaforo";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const ULTIMOS_AVISOS = 120;
const ULTIMOS_MENSAJES = 200;
export const LARGO_MAXIMO = 1000;
// «@agente» en cualquier parte del mensaje es una pregunta para él.
const AL_AGENTE = /@agente\b/i;
const CARPETA = "carpeta-en-el-chat:";
// Los veredictos de los últimos tres días: los más viejos ya están en la lista de trabajadores.
const VEREDICTOS_DE_MS = 3 * 24 * 60 * 60 * 1000;
const VEREDICTO = { apto: "Apto", observado: "Observado", no_apto: "No apto" } as const;
const RETIRADO = "Mensaje retirado: traía un dato de salud, que no va en el chat.";

/** Las clases de lo que se ve en el chat: las tres de un aviso del agente y las de lo conversado. */
export type ClaseDeMensaje = "aviso" | "recordatorio" | "escalamiento" | "mensaje" | "respuesta" | "sugerencia" | "solicitud" | "plazo" | "falla" | "veredicto";

export type MensajeDelChat = {
  id: string;
  clase: ClaseDeMensaje;
  /** Un aviso que el agente ya había mandado, o algo escrito en el chat. */
  esAviso: boolean;
  /** Quien lo escribió en el chat; null si fue el agente o si es un aviso. */
  autor: string | null;
  empresa: string | null;
  esMio: boolean;
  asunto: string | null;
  texto: string;
  creadoEn: string;
  /** La conversación: un contratista en una obra. null en un aviso que no nombra a ninguno. */
  contratoMarcoId: string | null;
  obra: string;
  /** Solo en un aviso: a qué empresa iba. */
  para: string;
  esParaMi: boolean;
  /** La persona le preguntó al agente con este mensaje, y si él ya le respondió. */
  alAgente: boolean;
  respondido: boolean;
  /** Adónde lleva el mensaje, si lleva a alguna pantalla de quien mira. */
  enlace: { href: string; nombre: string } | null;
  /** Solo en una solicitud. */
  plazo: string | null;
  resuelta: boolean;
  /** Lo que el agente dijo de un trabajador, por partes; null si el mensaje no es de uno. */
  revision: RevisionEnElChat | null;
  /** Solo en el aviso «Ordené su carpeta»: cada persona con su estado. */
  carpeta: CarpetaEnElChat | null;
};
export type { CarpetaEnElChat, RevisionEnElChat };

/** Las conversaciones que quien mira puede abrir: una por contratista y obra. */
export async function conversacionesDe(quien: Usuario) {
  if (quien.rol === "portero") return [];
  const marcos = await db.contratoMarco.findMany({
    where: alcance(quien).contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: { select: { nombre: true, mandante: { select: { razonSocial: true } } } }, contratista: { select: { razonSocial: true } } },
  });
  return marcos.map((marco) => ({
    contratoMarcoId: marco.id,
    obraId: marco.obraId,
    contratistaId: marco.contratistaId,
    contratista: marco.contratista.razonSocial,
    mandante: marco.obra.mandante.razonSocial,
    obra: marco.obra.nombre,
  }));
}
export type Conversacion = Awaited<ReturnType<typeof conversacionesDe>>[number];

/**
 * El chat de quien mira: sus conversaciones y, del más viejo al más nuevo, los avisos a empresas
 * que tiene en su alcance junto con lo que se escribió. El contratista ve solo lo suyo; la
 * constructora, lo de sus contratistas. Lo que va a un trabajador no entra: es de su carpeta.
 */
export async function chatDe(quien: Usuario) {
  const conversaciones = await conversacionesDe(quien);
  // El agente del chat se enciende en el despliegue (agente/chat.ts): la pantalla lo dice.
  const agenteEncendido = process.env["AGENTE_EN_EL_CHAT"] === "1";
  if (conversaciones.length === 0) return { conversaciones, mensajes: [] as MensajeDelChat[], agenteEncendido };
  const [avisos, escritos, revisados] = await Promise.all([
    db.aviso.findMany({
      where: { AND: [alcance(quien).avisos, { paraEmpresaId: { not: null } }] },
      orderBy: { creadoEn: "desc" },
      take: ULTIMOS_AVISOS,
      include: { obra: { select: { nombre: true } }, paraEmpresa: { select: { id: true, tipo: true, razonSocial: true } } },
    }),
    db.mensajeDeChat.findMany({
      where: { contratoMarcoId: { in: conversaciones.map((c) => c.contratoMarcoId) } },
      orderBy: { creadoEn: "desc" },
      take: ULTIMOS_MENSAJES,
    }),
    // Lo que el agente dictaminó hace poco de cada trabajador. Sale de la asignación misma, así
    // que no se guarda dos veces ni repite el aviso de la carpeta: si lo revisa de nuevo, cambia.
    db.asignacion.findMany({
      where: {
        AND: [
          alcance(quien).asignaciones,
          { contratoMarcoId: { in: conversaciones.map((c) => c.contratoMarcoId) }, veredicto: { not: null }, veredictoEn: { gte: new Date(Date.now() - VEREDICTOS_DE_MS) } },
        ],
      },
      select: { id: true, contratoMarcoId: true, veredicto: true, veredictoEn: true, veredictoRazon: true, trabajador: { select: { nombre: true } } },
    }),
  ]);
  const porId = new Map(conversaciones.map((c) => [c.contratoMarcoId, c]));
  const respondidos = new Set(escritos.map((e) => e.enRespuestaA));

  const mensajes: MensajeDelChat[] = [
    ...avisos.map((aviso) => {
      // Un aviso sin contrato marco es de la conversación del contratista que lo recibió en esa obra.
      const suya =
        (aviso.contratoMarcoId && porId.get(aviso.contratoMarcoId)) ||
        (aviso.paraEmpresa?.tipo === "contratista"
          ? conversaciones.find((c) => c.contratistaId === aviso.paraEmpresaId && c.obraId === aviso.obraId)
          : undefined);
      return {
        id: aviso.id,
        clase: aviso.tipo,
        esAviso: true,
        autor: null,
        empresa: null,
        esMio: false,
        asunto: aviso.asunto,
        texto: aviso.texto,
        creadoEn: aviso.creadoEn.toISOString(),
        contratoMarcoId: suya?.contratoMarcoId ?? null,
        obra: aviso.obra.nombre,
        para: aviso.paraEmpresa?.razonSocial ?? "",
        esParaMi: aviso.paraEmpresaId === quien.empresaId,
        alAgente: false,
        respondido: false,
        enlace: null,
        plazo: null,
        resuelta: false,
        revision: null,
        carpeta: null,
      };
    }),
    ...escritos.map((escrito) => {
      const suya = porId.get(escrito.contratoMarcoId)!;
      return {
        id: escrito.id,
        clase: escrito.clase as ClaseDeMensaje,
        esAviso: false,
        autor: escrito.usuarioId ? escrito.autor : null,
        empresa: escrito.empresaId ? (escrito.empresaId === suya.contratistaId ? suya.contratista : suya.mandante) : null,
        esMio: escrito.usuarioId === quien.usuarioId,
        asunto: null,
        texto: escrito.retiradoEn ? RETIRADO : escrito.texto,
        creadoEn: escrito.creadoEn.toISOString(),
        contratoMarcoId: escrito.contratoMarcoId,
        obra: suya.obra,
        para: "",
        esParaMi: false,
        alAgente: escrito.alAgente,
        respondido: respondidos.has(escrito.id),
        // La pantalla de la carpeta es del contratista: solo a él se le ofrece el enlace.
        enlace:
          quien.rol === "contratista" && escrito.clave?.startsWith(CARPETA)
            ? { href: `/contratista/carpeta?carpeta=${escrito.clave.slice(CARPETA.length)}`, nombre: "Ver el avance y confirmar" }
            : null,
        plazo: escrito.plazo?.toISOString() ?? null,
        resuelta: escrito.resueltaEn != null,
        revision: null,
        carpeta: null,
      };
    }),
    ...revisados.map((asignacion) => ({
      id: `veredicto:${asignacion.id}:${asignacion.veredictoEn!.getTime()}`,
      clase: "veredicto" as const,
      esAviso: false,
      autor: null,
      empresa: null,
      esMio: false,
      asunto: null,
      // Sin montos: la razón puede nombrar un sueldo, y esto lo lee también la constructora.
      texto: `${asignacion.trabajador.nombre}: ${VEREDICTO[asignacion.veredicto!]}.${asignacion.veredictoRazon ? ` ${asignacion.veredictoRazon.replace(/\$\s?\d[\d.]*/g, "[monto]")}` : ""}`,
      creadoEn: asignacion.veredictoEn!.toISOString(),
      contratoMarcoId: asignacion.contratoMarcoId,
      obra: porId.get(asignacion.contratoMarcoId)!.obra,
      para: "",
      esParaMi: false,
      alAgente: false,
      respondido: false,
      enlace: null,
      plazo: null,
      resuelta: false,
      revision: null,
      carpeta: null,
    })),
  ].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
  // Las partes de lo que el agente dijo de cada trabajador, para que el chat no sea un muro de texto.
  const porAsignacion = new Map<string, string>([
    ...revisados.map((a) => [`veredicto:${a.id}:${a.veredictoEn!.getTime()}`, a.id] as [string, string]),
    ...avisos.flatMap((a) => (a.asignacionId ? [[a.id, a.asignacionId] as [string, string]] : [])),
  ]);
  const porCarpeta = new Map(avisos.flatMap((a) => { const id = carpetaDelAviso(a.clave); return id ? [[a.id, id] as [string, string]] : []; }));
  const { revisiones, carpetas } = await fichasDelChat(quien, porAsignacion, porCarpeta);
  for (const m of mensajes) {
    m.revision = revisiones.get(m.id) ?? null;
    m.carpeta = carpetas.get(m.id) ?? null;
  }
  // El agente le avisa el mismo hecho a las dos partes. El contratista ve solo su copia; la
  // constructora vería las dos, así que de cada par se queda con la que es para ella.
  const mias = new Set(mensajes.filter((m) => m.esAviso && m.esParaMi).map(mismoHecho));
  return { conversaciones, mensajes: mensajes.filter((m) => !m.esAviso || m.esParaMi || !mias.has(mismoHecho(m))), agenteEncendido };
}
export type ChatDeLaObra = Awaited<ReturnType<typeof chatDe>>;

const mismoHecho = (m: MensajeDelChat) => `${m.obra}|${m.asunto}|${m.creadoEn.slice(0, 16)}`;

/**
 * El color de cada conversación: el del semáforo de ese contratista en esa obra, con el mismo
 * cálculo que el panel. Aquí no se decide ningún color.
 */
export async function coloresDelChat(quien: Usuario): Promise<Record<string, Color>> {
  if (quien.rol === "portero") return {};
  const obras = await semaforoDe(quien);
  return Object.fromEntries(obras.flatMap((obra) => obra.contratistas.map((c) => [c.contratoMarcoId, c.color])));
}

/**
 * Deja el aviso de plazo vencido en las solicitudes que nadie dio por cumplidas. No usa el
 * modelo ni la cola: es una fecha que pasó. La clave impide avisar dos veces.
 */
export async function vencerSolicitudes(quien: Usuario) {
  const conversaciones = await conversacionesDe(quien);
  const vencidas = await db.mensajeDeChat.findMany({
    where: {
      contratoMarcoId: { in: conversaciones.map((c) => c.contratoMarcoId) },
      clase: "solicitud",
      resueltaEn: null,
      plazo: { lt: new Date() },
    },
  });
  for (const solicitud of vencidas) {
    const clave = `plazo:${solicitud.id}`;
    const pedido = solicitud.texto.split(" Plazo:")[0];
    await db.mensajeDeChat.upsert({
      where: { clave },
      update: {},
      create: {
        clave,
        obraId: solicitud.obraId,
        contratoMarcoId: solicitud.contratoMarcoId,
        autor: "Agente",
        clase: "plazo",
        enRespuestaA: solicitud.id,
        texto: `Venció el plazo y sigue pendiente. ${pedido} Quien la pidió puede marcarla como cumplida o insistir.`,
      },
    });
  }
}

/** Alguien de la constructora da por cumplida una solicitud de una conversación suya. */
export async function cumplirSolicitud(quien: Usuario, mensajeId: string) {
  if (quien.rol === "contratista") return;
  const conversaciones = await conversacionesDe(quien);
  await db.mensajeDeChat.updateMany({
    where: { id: mensajeId, clase: "solicitud", resueltaEn: null, contratoMarcoId: { in: conversaciones.map((c) => c.contratoMarcoId) } },
    data: { resueltaEn: new Date() },
  });
}

/**
 * Guarda lo que alguien escribió en la conversación de un contratista. Solo escriben la
 * constructora y ese contratista: si el contrato marco no está en su alcance, no se guarda nada.
 */
export async function escribirEnElChat(quien: Usuario, autor: string, contratoMarcoId: string, escrito: string, preguntar = false) {
  const texto = escrito.trim().slice(0, LARGO_MAXIMO);
  const suya = (await conversacionesDe(quien)).find((c) => c.contratoMarcoId === contratoMarcoId);
  if (!suya || !texto) return null;
  const alAgente = preguntar || AL_AGENTE.test(texto);
  return db.$transaction(async (base) => {
    const mensaje = await base.mensajeDeChat.create({
      data: { obraId: suya.obraId, contratoMarcoId, usuarioId: quien.usuarioId, empresaId: quien.empresaId, autor, texto, alAgente },
    });
    // La web no llama al modelo: deja el evento y el proceso de fondo despierta al agente. Corre
    // por cuenta del contratista de la conversación, que es quien menos ve de los dos.
    // Si no le preguntaron, igual lo lee: solo comenta si le afecta.
    await encolar(
      base,
      {
        tipo: "mensaje_del_chat",
        obraId: suya.obraId,
        porCuentaDe: { rol: "contratista", empresaId: suya.contratistaId },
        contratoMarcoId,
        mensajeId: mensaje.id,
        motivo: alAgente ? "pregunta" : "lectura",
      },
      `chat:${mensaje.id}`,
    );
    return mensaje;
  });
}

/** El monto en riesgo estimado de cada conversación, solo para la constructora. */
export async function riesgosDelChat(quien: Usuario): Promise<Record<string, number>> {
  const riesgos = await montosEnRiesgo(quien);
  return Object.fromEntries(Object.entries(riesgos).flatMap(([contratoMarcoId, { monto }]) => (monto > 0 ? [[contratoMarcoId, monto]] : [])));
}

/**
 * Deja en la conversación que el contratista subió una carpeta de trabajadores desde el chat y
 * que el agente la está leyendo. No despierta al agente: de la carpeta ya se encarga su propio
 * evento, y el resumen llega después como un aviso suyo.
 */
export async function anunciarCarpeta(quien: Usuario, autor: string, contratoMarcoId: string, carpetaId: string) {
  const suya = (await conversacionesDe(quien)).find((c) => c.contratoMarcoId === contratoMarcoId);
  if (!suya) return;
  const comun = { obraId: suya.obraId, contratoMarcoId };
  // Primero lo que dice la persona y después el agente: con la misma hora saldrían en cualquier orden.
  const ahora = Date.now();
  await db.mensajeDeChat.createMany({
    data: [
      { ...comun, usuarioId: quien.usuarioId, empresaId: quien.empresaId, autor, creadoEn: new Date(ahora), texto: "Subí una carpeta con los papeles de mis trabajadores." },
      {
        ...comun,
        autor: "Agente",
        clase: "respuesta",
        clave: `${CARPETA}${carpetaId}`,
        creadoEn: new Date(ahora + 1),
        texto: "Recibí la carpeta y la estoy leyendo. Asigno cada papel a su trabajador y, antes de crear a nadie, le muestro lo que entendí para que lo confirme. Cuando termine dejo aquí cómo quedó cada persona.",
      },
    ],
  });
}
