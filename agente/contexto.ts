import { db } from '../lib/db'
import type { PendienteDelDia } from '../lib/reglas'
import type { Evento, Parte } from '../lib/tipos'
import type { Prisma } from '../prisma/generated/client'

/** Un error que el modelo puede corregir: se le devuelve como resultado de la herramienta. */
export class ErrorDeHerramienta extends Error {}

// Provisorio: cuando exista lib/permisos/, este filtro se reemplaza por el de ahí.
function alcance(parte: Parte): Prisma.ContratoMarcoWhereInput {
  return parte.rol === 'mandante'
    ? { obra: { mandanteId: parte.empresaId } }
    : { contratistaId: parte.empresaId }
}

/**
 * Todo lo que una ejecución puede tocar cuelga de un contrato marco que la parte puede ver.
 * Las herramientas buscan siempre a través de él, así que un id ajeno no aparece.
 */
export async function abrirContexto(evento: Evento, contratoMarcoId: string) {
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: contratoMarcoId, obraId: evento.obraId }, alcance(evento.porCuentaDe)] },
    include: { obra: true, contratista: true },
  })
  if (!marco) throw new Error('El contrato marco no existe o está fuera del alcance de la parte.')

  return {
    evento,
    marco,
    /** Asignaciones que ya tienen veredicto en esta ejecución. */
    dictaminadas: new Set<string>(),
    /** A quiénes ya se les avisó en esta ejecución. */
    avisados: new Set<'contratista' | 'mandante'>(),
    /** A quiénes hay que avisarles antes de terminar. */
    porAvisar: new Set<'contratista' | 'mandante'>(),
    /** Lo que el modelo tiene que juzgar del cruce del día, por registro. */
    pendientesDelDia: new Map<string, PendienteDelDia>(),
    /** Documentos que no se pudieron leer en esta ejecución. */
    ilegibles: new Set<string>(),
  }
}
export type Contexto = Awaited<ReturnType<typeof abrirContexto>>

export async function buscarAsignacion(contexto: Contexto, asignacionId: string) {
  const asignacion = await db.asignacion.findFirst({
    where: { id: asignacionId, contratoMarcoId: contexto.marco.id },
    include: {
      trabajador: true,
      documentos: { where: { origen: 'subido' }, orderBy: { creadoEn: 'desc' } },
    },
  })
  if (!asignacion) throw new ErrorDeHerramienta(`No existe la asignación ${asignacionId}.`)
  return asignacion
}
