import { db } from '../lib/db'
import { alcance } from '../lib/permisos'
import type { PendienteDelDia, Retencion } from '../lib/reglas'
import type { Evento } from '../lib/tipos'

/** Un error que el modelo puede corregir: se le devuelve como resultado de la herramienta. */
export class ErrorDeHerramienta extends Error {}

/** Lo que puede ver el agente: solo lo de la parte por la que actúa, en la obra del evento. */
export function alcanceDe({ porCuentaDe, obraId }: Evento) {
  return alcance({ tipo: 'parte', ...porCuentaDe, obraId })
}

/**
 * Todo lo que una ejecución puede tocar cuelga de un contrato marco que la parte puede ver.
 * Las herramientas buscan siempre a través de él, así que un id ajeno no aparece.
 */
export async function abrirContexto(evento: Evento, contratoMarcoId: string) {
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: contratoMarcoId }, alcanceDe(evento).contratosMarco] },
    include: { obra: { include: { mandante: true } }, contratista: true },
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
    /** La retención que hay que proponer por un mes que no calza. El cálculo es del código. */
    retencion: null as (Retencion & { propuestaId: string | null }) | null,
    retencionPropuesta: false,
    /** Lo que arriesga el mandante por ese mes. Lo escribe el código y va solo en su aviso. */
    riesgo: null as string | null,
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
