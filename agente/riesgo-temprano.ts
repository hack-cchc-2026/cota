import { db } from '../lib/db'
import type { Alcance } from '../lib/permisos'
import { enRiesgoTemprano, fechaEnChile, nombreDelMes, type PersonaEnRiesgo, type SenalDeRiesgo } from '../lib/reglas'
import { vencimientos } from '../lib/vencimientos'
import { comoFecha } from './dia'

const iso = (fecha: Date) => fecha.toISOString().slice(0, 10)
const SIN_COTIZAR = ['sin_cotizar', 'dias_sin_cotizar']
const SIN_PAGAR = ['dias_sin_pagar']

/**
 * La gente de una obra que acumula algo sin corregir y ya trabaja o puede entrar. Quien está
 * detenido en la puerta y nunca ha trabajado no entra aquí: ese ya está frenado. Lo de hoy tampoco:
 * de eso se avisa en el momento.
 */
export async function riesgoTemprano(ver: Alcance, obraId: string, hoy: string): Promise<PersonaEnRiesgo[]> {
  const [asignaciones, porVencer] = await Promise.all([
    db.asignacion.findMany({
      where: {
        AND: [
          ver.asignaciones,
          { contratoMarco: { obraId } },
          { OR: [{ ingreso: 'aprobado' }, { registrosDia: { some: { enAsistencia: true, fecha: { lt: comoFecha(hoy) } } } }] },
        ],
      },
      include: {
        trabajador: { select: { nombre: true } },
        contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
        registrosDia: { where: { fecha: { lt: comoFecha(hoy) } }, orderBy: { fecha: 'asc' } },
        hallazgos: { where: { estado: 'abierto' }, orderBy: { creadoEn: 'asc' }, include: { cierreMes: true } },
        casos: { where: { tipo: 'suspension_de_ingreso', estado: { not: 'cerrado' } }, select: { id: true } },
      },
    }),
    vencimientos(ver, hoy),
  ])

  return enRiesgoTemprano(
    asignaciones.map((a) => {
      const senales: SenalDeRiesgo[] = []
      const marcas = a.registrosDia.filter((r) => r.enAsistencia)
      // Con la suspensión ya propuesta, eso va como caso en el mismo parte.
      if (a.ingreso !== 'aprobado' && marcas.length > 0 && a.casos.length === 0) {
        senales.push({ clase: 'trabaja_sin_ingreso', dias: marcas.length, desde: iso(marcas[0]!.fecha) })
      }
      for (const h of a.hallazgos) {
        const desde = fechaEnChile(h.creadoEn)
        // Si una persona dejó apto el legajo, manda ese criterio.
        if (h.cruce === 'papel_papel' && a.veredicto !== 'apto') {
          senales.push({ clase: 'papeles_por_corregir', regla: h.regla, grave: h.gravedad === 'no_apto', desde })
        }
        const mes = h.cierreMes
        const faltan = (hechos: number | null | undefined) => (mes && hechos != null ? Math.max(mes.diasTrabajados - hechos, 0) || null : null)
        const comun = { mes: mes ? nombreDelMes(mes.periodo) : null, desde }
        if (SIN_COTIZAR.includes(h.regla)) senales.push({ clase: 'sin_cotizar', dias: faltan(h.regla === 'sin_cotizar' ? (mes?.diasCotizados ?? 0) : mes?.diasCotizados), ...comun })
        if (SIN_PAGAR.includes(h.regla)) senales.push({ clase: 'sin_pagar', dias: faltan(mes?.diasPagados), ...comun })
      }
      for (const v of porVencer) {
        if (v.asignacionId !== a.id || v.dias >= 0 || v.clase === 'contrato_marco' || a.ingreso !== 'aprobado') continue
        senales.push({ clase: 'papel_vencido', papel: v.clase, desde: v.fecha })
      }
      const reclamos = a.registrosDia.filter((r) => r.confirmacion === 'no_calza' && !r.respuestaReclamo)
      if (reclamos.length > 0) {
        senales.push({ clase: 'reclamo_sin_respuesta', dias: reclamos.length, desde: iso(reclamos[0]!.fecha) })
      }
      return { nombre: a.trabajador.nombre, contratista: a.contratoMarco.contratista.razonSocial, senales }
    }),
  )
}
