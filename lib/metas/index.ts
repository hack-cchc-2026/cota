import { db } from "@/lib/db";
import { COLUMNAS, filaDe } from "@/lib/expediente/filas";
import type { Alcance } from "@/lib/permisos";
import { avanceDeLaMeta, type AvanceDeLaMeta, type EstadoDePersona } from "./plan";

export * from "./plan";

export const NOMBRES_DE_PAPELES = Object.fromEntries(COLUMNAS.map(({ clave, nombre }) => [clave, nombre]));

export const ESTADOS_DE_META = ["activa", "cumplida", "incompleta", "retirada"] as const;

/** Cómo quedó cada persona en la última revisión del agente, por asignación o por cupo sin datos. */
export type Seguimiento = Record<string, { estado: EstadoDePersona; avisadoPara: string | null }>;

const comoTexto = (fecha: Date) => fecha.toISOString().slice(0, 10);

/** Las metas de los contratos marco que quien mira puede ver, de la más próxima a la más lejana. */
export async function metasDe(ver: Alcance, filtro: { id?: string; contratoMarcoId?: string } = {}) {
  const marcos = await db.contratoMarco.findMany({
    where: { AND: [ver.contratosMarco, filtro.contratoMarcoId ? { id: filtro.contratoMarcoId } : {}] },
    select: { id: true, faena: true, obraId: true, obra: { select: { nombre: true } }, contratista: { select: { razonSocial: true } } },
  });
  const porId = new Map(marcos.map((marco) => [marco.id, marco]));
  const metas = await db.meta.findMany({
    where: { contratoMarcoId: { in: [...porId.keys()] }, ...(filtro.id ? { id: filtro.id } : {}) },
    orderBy: [{ fecha: "asc" }, { creadoEn: "asc" }],
  });
  return metas.map((meta) => ({ ...meta, fecha: comoTexto(meta.fecha), marco: porId.get(meta.contratoMarcoId)! }));
}
export type MetaVista = Awaited<ReturnType<typeof metasDe>>[number];

/**
 * Las personas de la meta con su legajo, más la gente del mismo contrato marco que se cargó
 * después de declararla y que entra en los cupos sin datos. Todo filtrado por quien mira.
 */
export async function personasDeLaMeta(ver: Alcance, meta: { contratoMarcoId: string; asignaciones: string[]; cantidad: number; creadoEn: Date }) {
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { contratoMarcoId: meta.contratoMarcoId }] },
    orderBy: { creadaEn: "asc" },
    include: {
      trabajador: true,
      documentos: { where: ver.documentos, orderBy: { creadoEn: "asc" } },
      hallazgos: { where: { AND: [ver.hallazgos, { estado: "abierto" }] } },
    },
  });
  const porId = new Map(asignaciones.map((a) => [a.id, a]));
  const declaradas = meta.asignaciones.flatMap((id) => (porId.has(id) ? [porId.get(id)!] : []));
  const libres = Math.max(0, meta.cantidad - declaradas.length);
  const nuevas = asignaciones
    .filter((a) => a.creadaEn > meta.creadoEn && !meta.asignaciones.includes(a.id) && a.ingreso !== "rechazado")
    .slice(0, libres);
  const dentro = new Set([...declaradas, ...nuevas].map((a) => a.id));
  const personas = [...declaradas, ...nuevas].map((a) => {
    const fila = filaDe(a);
    return {
      asignacionId: a.id,
      nombre: a.trabajador.nombre,
      ingreso: a.ingreso,
      veredicto: a.veredicto,
      veredictoRazon: a.veredictoRazon,
      enRevision: fila.enRevision,
      celdas: fila.celdas,
    };
  });
  const reemplazos = asignaciones
    .filter((a) => a.ingreso === "aprobado" && !dentro.has(a.id))
    .map((a) => ({ asignacionId: a.id, nombre: a.trabajador.nombre }));
  const fuera = asignaciones.filter((a) => !dentro.has(a.id)).map((a) => ({ asignacionId: a.id, nombre: a.trabajador.nombre, ingreso: a.ingreso }));
  return { personas, nuevas: nuevas.map((a) => a.id), reemplazos, fuera };
}

/** El avance de una meta hoy, calculado con el legajo y los veredictos. */
export async function avanceDe(
  ver: Alcance,
  meta: { contratoMarcoId: string; asignaciones: string[]; cantidad: number; creadoEn: Date; fecha: string },
  hoy: string,
): Promise<AvanceDeLaMeta & { nuevas: string[]; fuera: { asignacionId: string; nombre: string; ingreso: string }[] }> {
  const { personas, nuevas, reemplazos, fuera } = await personasDeLaMeta(ver, meta);
  const avance = avanceDeLaMeta({ hoy, fecha: meta.fecha, cantidad: meta.cantidad, personas, nombres: NOMBRES_DE_PAPELES, reemplazos });
  return { ...avance, nuevas, fuera };
}

/** La clave del caso que sigue a una persona de la meta, o a un cupo sin datos. */
export const claveDeCaso = (metaId: string, persona: { asignacionId: string | null; nombre: string }, indice: number) =>
  `meta:${metaId}:${persona.asignacionId ?? `cupo-${indice + 1}`}`;

export const claveDeAlternativa = (metaId: string) => `meta:${metaId}:alternativa`;
