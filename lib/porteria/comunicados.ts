import { db } from "@/lib/db";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { horaEnChile } from "@/lib/reglas";
import { porqueDicho, responder } from "./frases";

// Lo que control le dice al portero sin que pregunte: cuando se suspende el ingreso de alguien de
// su obra y cuando se levanta. Sale de las propuestas de suspensión que una persona aprobó.

/** Cuánto hacia atrás se mira como máximo, para no repetir lo de la mañana al abrir la radio. */
const VENTANA_MS = 15 * 60 * 1000;

export type Comunicado = {
  /** La propuesta y el cambio: «<id>.s» al suspender, «<id>.l» al levantar. */
  id: string;
  tipo: "suspendido" | "levantado";
  nombre: string;
  /** Lo que dice la voz, entero. */
  texto: string;
  /** La frase corta para la pantalla. */
  motivo: string;
  hora: string;
  en: string;
};

export async function comunicadosDePorteria(
  quien: Quien,
  obraId: string,
  desde: Date,
  ahora: Date = new Date(),
): Promise<Comunicado[]> {
  if (quien.tipo !== "usuario" || !puede(quien, "consultar_porteria")) return [];
  const obra = await db.obra.findFirst({
    where: { AND: [{ id: obraId }, alcance(quien).obras] },
    select: { id: true },
  });
  if (!obra) return [];
  const piso = new Date(Math.max(desde.getTime(), ahora.getTime() - VENTANA_MS));
  const filas = await db.propuesta
    .findMany({
      where: {
        obraId: obra.id,
        tipo: "suspension",
        estado: "aprobada",
        asignacionId: { not: null },
        OR: [{ decididaEn: { gt: piso } }, { liberadaEn: { gt: piso } }],
      },
      select: {
        id: true,
        fundamento: true,
        decididaEn: true,
        liberadaEn: true,
        asignacion: { select: { trabajador: { select: { nombre: true } } } },
      },
      take: 20,
    })
    .catch(() => []);
  const comunicados: Comunicado[] = [];
  for (const f of filas) {
    const nombre = f.asignacion?.trabajador.nombre;
    if (!nombre) continue;
    if (f.decididaEn && f.decididaEn > piso) comunicados.push(armar(f.id, "suspendido", nombre, f.fundamento, f.decididaEn));
    if (f.liberadaEn && f.liberadaEn > piso) comunicados.push(armar(f.id, "levantado", nombre, f.fundamento, f.liberadaEn));
  }
  return comunicados.sort((a, b) => a.en.localeCompare(b.en));
}

/** El texto de un comunicado, para la voz. Solo lo que la portería ya puede ver. */
export async function textoDeComunicado(quien: Quien, id: string): Promise<string | null> {
  const [propuestaId, cambio] = id.split(".");
  if (!propuestaId || (cambio !== "s" && cambio !== "l")) return null;
  if (quien.tipo !== "usuario" || !puede(quien, "consultar_porteria")) return null;
  const f = await db.propuesta
    .findFirst({
      where: {
        AND: [{ id: propuestaId, tipo: "suspension", estado: "aprobada" }, { obra: alcance(quien).obras }],
      },
      select: {
        fundamento: true,
        liberadaEn: true,
        decididaEn: true,
        asignacion: { select: { trabajador: { select: { nombre: true } } } },
      },
    })
    .catch(() => null);
  const nombre = f?.asignacion?.trabajador.nombre;
  if (!f || !nombre) return null;
  if (cambio === "l" && !f.liberadaEn) return null;
  return armar(
    propuestaId,
    cambio === "s" ? "suspendido" : "levantado",
    nombre,
    f.fundamento,
    f.liberadaEn ?? f.decididaEn ?? new Date(),
  ).texto;
}

function armar(id: string, tipo: Comunicado["tipo"], nombre: string, fundamento: string, en: Date): Comunicado {
  const porque = porqueDicho(fundamento);
  return tipo === "suspendido"
    ? {
        id: `${id}.s`,
        tipo,
        nombre,
        texto: responder.suspendido(nombre, porque),
        motivo: `Ya no puede entrar: se suspendió su ingreso${porque ? ` porque ${porque}` : ""}.`,
        hora: horaEnChile(en),
        en: en.toISOString(),
      }
    : {
        id: `${id}.l`,
        tipo,
        nombre,
        texto: responder.levantado(nombre),
        motivo: "Ya puede entrar: se levantó la suspensión.",
        hora: horaEnChile(en),
        en: en.toISOString(),
      };
}
