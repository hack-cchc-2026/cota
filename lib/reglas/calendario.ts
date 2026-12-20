import { z } from 'zod'
import { horaEnChile } from './fechas'
import type { Horario } from './jornada'
import type { PasoDePlazo } from './plazos'

// Los plazos con fecha y hora de agente/instrucciones/07-control-diario.md.

const RECORDAR_A_LAS = 9
const ESCALAR_A_LAS = 10

/** Qué toca por la asistencia y la ficha de hoy, si todavía no llegan. */
export function pasoDelDia(ahora: Date): PasoDePlazo | null {
  const hora = Number(horaEnChile(ahora).split(':')[0])
  return hora >= ESCALAR_A_LAS ? 'escalar' : hora >= RECORDAR_A_LAS ? 'recordar' : null
}

// Los feriados de fecha fija. Faltan los que cambian cada año, como Viernes Santo.
const FERIADOS = new Set([
  '01-01',
  '05-01',
  '05-21',
  '07-16',
  '08-15',
  '09-18',
  '09-19',
  '11-01',
  '12-08',
  '12-25',
])

export const esFeriado = (fecha: string) => FERIADOS.has(fecha.slice(5))

/** Un día que la constructora y el contratista acordaron cambiar. Las horas van como HH:MM. */
export const CambioDeDia = z.object({
  fecha: z.iso.date(),
  que: z.enum(['no_se_trabaja', 'jornada_corta', 'se_recupera']),
  desde: z.string().nullable(),
  hasta: z.string().nullable(),
})
export type CambioDeDia = z.infer<typeof CambioDeDia>

export type Calendario = {
  horario: Horario
  desde?: string
  hasta?: string
  /** Los días acordados, del más antiguo al más nuevo: si se repite una fecha, vale el último. */
  cambios?: CambioDeDia[]
}

/** 0 es lunes. */
const diaDeLaSemana = (fecha: string) => (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7
// Una fecha que el contrato no dice como fecha («al entregar el terreno») no limita nada.
const comoLimite = (valor?: string) => (valor && /^\d{4}-/.test(valor) ? valor : null)
function dentroDelContrato(fecha: string, calendario: Calendario): boolean {
  const desde = comoLimite(calendario.desde)
  const hasta = comoLimite(calendario.hasta)
  return !((desde && fecha < desde) || (hasta && fecha > hasta))
}
export const cambioDel = (fecha: string, cambios: CambioDeDia[] = []) =>
  cambios.findLast((c) => c.fecha === fecha)

/** Si la obra abre ese día para este contrato. Las fechas van como AAAA-MM-DD. */
export function seTrabaja(fecha: string, calendario: Calendario): boolean {
  if (esFeriado(fecha) || !dentroDelContrato(fecha, calendario)) return false
  const cambio = cambioDel(fecha, calendario.cambios)
  if (cambio?.que === 'no_se_trabaja') return false
  return cambio?.que === 'se_recupera' || calendario.horario.dias.has(diaDeLaSemana(fecha))
}

export type Novedad = Omit<CambioDeDia, 'que'> & { que: CambioDeDia['que'] | 'feriado' }

// Más que el feriado más largo: sin otro día de trabajo en este plazo, no hay nada que recordar.
const DIAS_QUE_SE_MIRAN = 10

/**
 * Lo distinto que viene entre hoy y el próximo día de trabajo, incluido ese día: es lo que hay que
 * recordar hoy, porque mañana puede no haber nadie en la obra. Vacío si hoy no se trabaja.
 */
export function novedadesDesde(hoy: string, calendario: Calendario): Novedad[] {
  if (!seTrabaja(hoy, calendario)) return []
  const novedades: Novedad[] = []
  for (let i = 1; i <= DIAS_QUE_SE_MIRAN; i++) {
    const fecha = sumarDias(hoy, i)
    if (!dentroDelContrato(fecha, calendario)) break
    const cambio = cambioDel(fecha, calendario.cambios)
    if (esFeriado(fecha)) {
      // Un feriado en domingo no le cambia el día a nadie.
      if (calendario.horario.dias.has(diaDeLaSemana(fecha))) {
        novedades.push({ fecha, que: 'feriado', desde: null, hasta: null })
      }
    } else if (cambio) novedades.push(cambio)
    if (seTrabaja(fecha, calendario)) break
  }
  return novedades
}

/** La misma fecha si es de lunes a viernes y no es feriado; si no, la primera que lo sea. */
export function siguienteHabil(fecha: string): string {
  return esFeriado(fecha) || diaDeLaSemana(fecha) > 4 ? siguienteHabil(sumarDias(fecha, 1)) : fecha
}

export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10)
}

const ANTES_DE_VENCER = [1, 7, 15, 30]

/** Cuál de los avisos de un vencimiento toca hoy: 30, 15, 7 o 1 día antes, 0 si ya venció, o null si falta mucho. */
export function avisoDeVencimiento(hasta: string, hoy: string): number | null {
  if (hasta < hoy) return 0
  return ANTES_DE_VENCER.find((dias) => hasta <= sumarDias(hoy, dias)) ?? null
}
