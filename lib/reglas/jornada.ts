import { normalizar } from './texto'

// Ley 21.561, art. primero transitorio: 44 horas hasta el 25 de abril de 2026; 42 desde el 26 de
// abril de 2026; 40 desde el 26 de abril de 2028 (actualizar ese día). POR CONFIRMAR CON EL ABOGADO.
export const HORAS_SEMANALES_MAXIMAS = 42

const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO']
const DIA = `(${DIAS.join('|')})S?`
const HORA = '(\\d{1,2})(?::(\\d{2}))?'
const TRAMO = new RegExp(
  `${DIA}(?: A ${DIA})?,? DE ${HORA}(?: HORAS| HRS\\.?)? A ${HORA}`,
  'g',
)

export type Horario = {
  /** Minutos desde medianoche, por día: 0 es lunes. */
  dias: Map<number, { desde: number; hasta: number }>
  /** false si el texto nombra días u horas que no se pudieron interpretar. */
  completo: boolean
}

/** Lee «lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas». */
export function leerHorario(texto: string): Horario {
  const limpio = normalizar(texto)
  const dias: Horario['dias'] = new Map()
  for (const [, primero, ultimo, h1, m1, h2, m2] of limpio.matchAll(TRAMO)) {
    const inicio = DIAS.indexOf(primero!)
    const fin = ultimo ? DIAS.indexOf(ultimo) : inicio
    const desde = Number(h1) * 60 + Number(m1 ?? 0)
    const hasta = Number(h2) * 60 + Number(m2 ?? 0)
    for (let dia = inicio; dia <= fin; dia++) dias.set(dia, { desde, hasta })
  }
  const resto = limpio.replace(TRAMO, '')
  const quedan = new RegExp(`${DIAS.join('|')}|\\d:\\d`).test(resto)
  return { dias, completo: dias.size > 0 && !quedan }
}

/** Horas de trabajo por semana, sin la colación si el texto dice cuánto dura. */
export function horasSemanales(texto: string, { dias }: Horario): number {
  const limpio = normalizar(texto)
  const minutos = limpio.match(/(\d+) MINUTOS/)
  const colacion = /(UNA|1) HORA DE COLACION/.test(limpio)
    ? 60
    : limpio.includes('COLACION') && minutos
      ? Number(minutos[1])
      : 0
  const total = [...dias.values()].reduce((t, d) => t + d.hasta - d.desde - colacion, 0)
  return total / 60
}

export function cabeEn(jornada: Horario, obra: Horario): boolean {
  return [...jornada.dias].every(([dia, { desde, hasta }]) => {
    const abierta = obra.dias.get(dia)
    return abierta !== undefined && desde >= abierta.desde && hasta <= abierta.hasta
  })
}
