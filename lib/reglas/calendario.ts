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

/** Si la obra abre ese día para este contrato. Las fechas van como AAAA-MM-DD. */
export function seTrabaja(
  fecha: string,
  { horario, desde, hasta }: { horario: Horario; desde?: string; hasta?: string },
): boolean {
  if (FERIADOS.has(fecha.slice(5))) return false
  if ((desde && fecha < desde) || (hasta && /^\d{4}-/.test(hasta) && fecha > hasta)) return false
  const dia = (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7
  return horario.dias.has(dia)
}

export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10)
}

const ANTES_DE_VENCER = [7, 30]

/** Cuál de los avisos de un vencimiento toca hoy: 30, 7, 0 si ya venció, o null si falta mucho. */
export function avisoDeVencimiento(hasta: string, hoy: string): number | null {
  if (hasta < hoy) return 0
  return ANTES_DE_VENCER.find((dias) => hasta <= sumarDias(hoy, dias)) ?? null
}
