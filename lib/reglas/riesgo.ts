import { pesos } from './mes'

// Cuánto arriesga el mandante según lo que haga con un estado de pago que no calza. Compara tres
// caminos con los datos del mes. Es una referencia para decidir, no un cálculo legal: cada supuesto
// va escrito al lado del monto y los confirma el abogado. Solo se le muestra al mandante.

/** Supuestos de ejemplo. Por confirmar con el abogado. */
export const SUPUESTOS_DE_RIESGO = {
  /** Cuántos meses de sueldo se podrían cobrar mientras dura un juicio. */
  mesesDeJuicio: 6,
  /** Meses de sueldo por no avisar el término con anticipación. */
  mesesDeAviso: 1,
  /** Meses de sueldo por año trabajado, y hasta cuántos años se cuentan. */
  mesesPorAno: 1,
  topeDeAnos: 11,
}
export type SupuestosDeRiesgo = typeof SUPUESTOS_DE_RIESGO

/** Un trabajador con días sin cotizar en el mes. */
export type Afectado = {
  nombre: string
  /** Sueldo mensual de su contrato. null si no se conoce. */
  sueldo: number | null
  /** Su primer día en la obra, AAAA-MM-DD. null si no se conoce. */
  desde: string | null
}

export type ClaveDeEscenario = 'retener_y_pagar' | 'retener_sin_pagar' | 'pagar_igual'
export type Escenario = {
  clave: ClaveDeEscenario
  titulo: string
  /** Lo que queda sin cubrir si los trabajadores demandan. null si falta un dato para calcularlo. */
  sinCubrir: number | null
  explicacion: string
}
export type Riesgo = {
  /** Lo que se debe hoy por el mes. null si los papeles no traen montos. */
  deuda: number | null
  /** Lo que se sumaría con un juicio, además de la deuda. null si no se conoce ningún sueldo. */
  juicio: { monto: number; conceptos: { concepto: string; monto: number }[] } | null
  escenarios: Escenario[]
  supuestos: string[]
}

/** Años que se cuentan entre dos fechas: los completos, y uno más si sobran más de seis meses. */
export function anosDeServicio(desde: string, hasta: string): number {
  const [a1, m1, d1] = desde.split('-').map(Number) as [number, number, number]
  const [a2, m2, d2] = hasta.split('-').map(Number) as [number, number, number]
  const meses = (a2 - a1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)
  if (meses < 12) return 0
  const sobran = meses % 12
  return Math.floor(meses / 12) + (sobran > 6 || (sobran === 6 && d2 !== d1) ? 1 : 0)
}

const enMeses = (n: number) => (n === 1 ? '1 mes' : `${n} meses`)

export function compararEscenarios(
  { deuda, afectados, hoy }: { deuda: number | null; afectados: Afectado[]; hoy: string },
  supuestos: SupuestosDeRiesgo = SUPUESTOS_DE_RIESGO,
): Riesgo {
  const conSueldo = afectados.flatMap((a) => (a.sueldo ? [{ ...a, sueldo: a.sueldo }] : []))
  const sinSueldo = afectados.filter((a) => !a.sueldo)
  const sumar = (meses: (a: (typeof conSueldo)[number]) => number) =>
    Math.round(conSueldo.reduce((total, a) => total + a.sueldo * meses(a), 0))
  const anos = (desde: string | null) => (desde ? Math.min(anosDeServicio(desde, hoy), supuestos.topeDeAnos) : 0)

  const conceptos = [
    { concepto: `Sueldos durante un juicio de ${enMeses(supuestos.mesesDeJuicio)}`, monto: sumar(() => supuestos.mesesDeJuicio) },
    { concepto: 'Mes de aviso', monto: sumar(() => supuestos.mesesDeAviso) },
    { concepto: 'Años de servicio', monto: sumar((a) => anos(a.desde) * supuestos.mesesPorAno) },
  ].filter((c) => c.monto > 0)
  const juicio = conSueldo.length > 0 ? { monto: conceptos.reduce((total, c) => total + c.monto, 0), conceptos } : null

  const quienes = conSueldo.length === 1 ? '1 trabajador' : `${conSueldo.length} trabajadores`
  return {
    deuda,
    juicio,
    escenarios: [
      {
        clave: 'retener_y_pagar',
        titulo: 'Retener y pagar lo adeudado',
        sinCubrir: deuda === null ? null : 0,
        explicacion: `La deuda${deuda === null ? '' : ` de ${pesos(deuda)}`} se paga con lo retenido. No descarta otros reclamos.`,
      },
      {
        clave: 'retener_sin_pagar',
        titulo: 'Retener y no pagar',
        sinCubrir: juicio && juicio.monto,
        explicacion: 'Lo retenido cubre la deuda, pero los trabajadores siguen sin cobrar y pueden demandar.',
      },
      {
        clave: 'pagar_igual',
        titulo: 'Pagar el estado de pago sin retener',
        sinCubrir: deuda === null || !juicio ? null : deuda + juicio.monto,
        explicacion: 'La plata ya salió y la deuda sigue abierta: no queda nada retenido para cubrirla.',
      },
    ],
    supuestos: [
      ...(juicio ? [`Se calcula como si demandaran ${quienes} con días sin cotizar, y todos ganaran.`] : []),
      ...(sinSueldo.length > 0
        ? [`No entra en la cuenta, porque no conozco su sueldo: ${sinSueldo.map((a) => a.nombre).join(', ')}.`]
        : []),
      ...(juicio ? [`Los ${enMeses(supuestos.mesesDeJuicio)} de juicio son un ejemplo, no un plazo conocido.`] : []),
      'No incluye reajustes, intereses, recargos, multas ni abogados.',
      'Qué se puede cobrar y cuánto responde la constructora está por confirmar con el abogado.',
    ],
  }
}

/** La comparación en texto, para el aviso al mandante. null si no hay ningún monto que mostrar. */
export function explicarRiesgo({ juicio, escenarios, supuestos }: Riesgo): string | null {
  if (!juicio) return null
  return [
    'Cuánto podría quedar sin cubrir si esto termina en una demanda (estimación):',
    ...escenarios.map(
      (e) => `- ${e.titulo}: ${e.sinCubrir === null ? 'sin monto, faltan datos' : pesos(e.sinCubrir)}. ${e.explicacion}`,
    ),
    '',
    `De dónde sale: ${juicio.conceptos.map((c) => `${c.concepto.toLowerCase()}, ${pesos(c.monto)}`).join('; ')}.`,
    ...supuestos.map((s) => `- ${s}`),
  ].join('\n')
}
