import { db } from '../lib/db'
import { compararEscenarios, explicarRiesgo } from '../lib/reglas'

/**
 * Lo que arriesga el mandante por un mes que no calza, en texto. Usa los días que ya dejó guardados
 * el cierre. Solo puede ir en mensajes a la constructora: nombra montos y habla de retener.
 */
export async function riesgoDelMes(
  { contratoMarcoId, periodo, deuda, hoy }: { contratoMarcoId: string; periodo: string; deuda: number | null; hoy: string },
): Promise<string | null> {
  const cierres = await db.cierreMes.findMany({
    where: { periodo, asignacion: { contratoMarcoId }, diasCotizados: { not: null } },
    include: {
      asignacion: {
        include: {
          trabajador: { select: { nombre: true } },
          registrosDia: { where: { enAsistencia: true }, orderBy: { fecha: 'asc' }, take: 1, select: { fecha: true } },
        },
      },
    },
  })
  const afectados = cierres
    .filter((c) => c.diasCotizados! < c.diasTrabajados)
    .map(({ asignacion }) => ({
      nombre: asignacion.trabajador.nombre,
      sueldo: asignacion.sueldo,
      desde: asignacion.registrosDia[0]?.fecha.toISOString().slice(0, 10) ?? null,
    }))
  return explicarRiesgo(compararEscenarios({ deuda, afectados, hoy }))
}
