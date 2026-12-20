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

const NOMBRES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const hora = (minutos: number) => `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, '0')}`

/** Los tramos de la jornada que quedan fuera del horario de la obra: «el sábado de 9:00 a 13:00». */
export function tramosFuera(jornada: Horario, obra: Horario): string[] {
  const fuera: { dia: number; desde: number; hasta: number }[] = []
  for (const [dia, { desde, hasta }] of [...jornada.dias].sort(([a], [b]) => a - b)) {
    const abierta = obra.dias.get(dia)
    if (!abierta) {
      fuera.push({ dia, desde, hasta })
      continue
    }
    if (desde < abierta.desde) fuera.push({ dia, desde, hasta: Math.min(hasta, abierta.desde) })
    if (hasta > abierta.hasta) fuera.push({ dia, desde: Math.max(desde, abierta.hasta), hasta })
  }
  // Los días seguidos con el mismo tramo se dicen juntos: «de lunes a viernes de 17:30 a 18:00».
  const grupos: { primero: number; ultimo: number; desde: number; hasta: number }[] = []
  for (const t of fuera) {
    const previo = grupos.at(-1)
    if (previo && previo.ultimo === t.dia - 1 && previo.desde === t.desde && previo.hasta === t.hasta) {
      previo.ultimo = t.dia
    } else {
      grupos.push({ primero: t.dia, ultimo: t.dia, desde: t.desde, hasta: t.hasta })
    }
  }
  return grupos.map(({ primero, ultimo, desde, hasta }) => {
    const dias =
      primero === ultimo ? `el ${NOMBRES[primero]}` : `de ${NOMBRES[primero]} a ${NOMBRES[ultimo]}`
    return `${dias} de ${hora(desde)} a ${hora(hasta)}`
  })
}

/**
 * Lo que no calza en la jornada, dicho por el código para que el hallazgo nombre el problema y no
 * lo que cumple: el tramo fuera del horario de la obra y las horas de más. Null en cada parte que
 * calza o que el código no alcanza a leer; entonces la redacta el modelo.
 */
export function problemaDeJornada(
  texto: string,
  horarioDeLaObra: string | null,
): { fuera: string | null; exceso: string | null } {
  const pactada = leerHorario(texto)
  if (!pactada.completo) return { fuera: null, exceso: null }
  let fuera: string | null = null
  const obra = horarioDeLaObra ? leerHorario(horarioDeLaObra) : null
  const tramos = obra?.completo ? tramosFuera(pactada, obra) : []
  if (tramos.length > 0) {
    const lista = tramos.length === 1 ? tramos[0]! : `${tramos.slice(0, -1).join(', ')} y ${tramos.at(-1)}`
    fuera = `${lista[0]!.toUpperCase()}${lista.slice(1)} ${tramos.length === 1 ? 'queda' : 'quedan'} fuera del horario de la obra.`
  }
  const horas = horasSemanales(texto, pactada)
  const exceso =
    horas > HORAS_SEMANALES_MAXIMAS
      ? `La jornada suma ${horas.toLocaleString('es-CL')} horas semanales sin la colación, más que el máximo de ${HORAS_SEMANALES_MAXIMAS}.`
      : null
  return { fuera, exceso }
}
