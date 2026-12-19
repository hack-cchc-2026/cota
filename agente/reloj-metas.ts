import { db } from '../lib/db'
import { esHabil } from '../lib/metas/plan'
import { fechaEnChile, horaEnChile } from '../lib/reglas'
import type { EventoNuevo } from '../lib/eventos'

const REVISAR_A_LAS = 8

/**
 * Cada día hábil, desde las 8:00, una revisión por cada meta activa: así el agente nota los
 * plazos que se acercan aunque nadie suba nada. La clave impide revisarla dos veces el mismo día.
 */
export async function metasPorRevisar(ahora = new Date()): Promise<{ evento: EventoNuevo; clave: string }[]> {
  const hoy = fechaEnChile(ahora)
  if (!esHabil(hoy) || Number(horaEnChile(ahora).split(':')[0]) < REVISAR_A_LAS) return []
  const metas = await db.meta.findMany({ where: { estado: 'activa' } })
  if (metas.length === 0) return []
  const marcos = await db.contratoMarco.findMany({
    where: { id: { in: metas.map((m) => m.contratoMarcoId) } },
    select: { id: true, obraId: true, contratistaId: true },
  })
  const porId = new Map(marcos.map((m) => [m.id, m]))
  const vencidos = metas.flatMap((meta) => {
    const marco = porId.get(meta.contratoMarcoId)
    if (!marco) return []
    return [
      {
        clave: `meta:${meta.id}:${hoy}`,
        evento: {
          tipo: 'revision_de_meta' as const,
          obraId: marco.obraId,
          porCuentaDe: { rol: 'contratista' as const, empresaId: marco.contratistaId },
          metaId: meta.id,
          contratoMarcoId: marco.id,
          fecha: hoy,
        },
      },
    ]
  })
  const yaEstan = await db.evento.findMany({ where: { clave: { in: vencidos.map((v) => v.clave) } }, select: { clave: true } })
  const claves = new Set(yaEstan.map((e) => e.clave))
  return vencidos.filter((v) => !claves.has(v.clave))
}
