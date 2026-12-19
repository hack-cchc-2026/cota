import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";

/**
 * Lo que le escribieron a la empresa de quien mira: los avisos, recordatorios y escalamientos
 * del agente, y lo que reclamó o respondió otra parte (un trabajador, un contratista). La constructora ve que un contratista recibió un aviso, pero esta lista es solo de
 * los suyos: nadie lee ni marca como leído el aviso de otra empresa.
 */
export async function avisosDeMiEmpresa(quien: Extract<Quien, { tipo: "usuario" }>) {
  const avisos = await db.aviso.findMany({
    where: { AND: [alcance(quien).avisos, { paraEmpresaId: quien.empresaId }] },
    orderBy: { creadoEn: "desc" },
    take: 200,
    include: {
      obra: { select: { nombre: true } },
      contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
      asignacion: { select: { id: true, trabajador: { select: { nombre: true } } } },
    },
  });
  const filas = avisos.map((aviso) => ({
    id: aviso.id,
    tipo: aviso.tipo,
    asunto: aviso.asunto,
    texto: aviso.texto,
    creadoEn: aviso.creadoEn,
    leidoEn: aviso.leidoEn,
    obra: aviso.obra.nombre,
    contratista: aviso.contratoMarco?.contratista.razonSocial ?? null,
    asignacionId: aviso.asignacion?.id ?? null,
    trabajador: aviso.asignacion?.trabajador.nombre ?? null,
    /** Un trabajador dijo que trabajó un día que no aparece: la constructora le puede responder. */
    esDiaFaltante: aviso.clave?.startsWith("dia-faltante:") === true,
  }));
  return { porLeer: filas.filter((a) => !a.leidoEn), leidos: filas.filter((a) => a.leidoEn) };
}
/** Cuántos avisos tiene por leer la empresa de quien mira. */
export function avisosPorLeer(quien: Extract<Quien, { tipo: "usuario" }>): Promise<number> {
  return db.aviso.count({ where: { AND: [alcance(quien).avisos, { paraEmpresaId: quien.empresaId, leidoEn: null }] } });
}

export type AvisoDeMiEmpresa = Awaited<ReturnType<typeof avisosDeMiEmpresa>>["porLeer"][number];
