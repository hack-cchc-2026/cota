// Cuánto arriesga la constructora si paga el estado de pago completo y el contratista no les paga a
// sus trabajadores. Es una ESTIMACIÓN para decidir, no una predicción: la cuenta es código, el
// modelo no interviene. El detalle y lo que falta confirmar: contenido/legal/riesgo-de-no-retener.md.
// Normas verificadas en LeyChile el 2026-12-19.
import type { ClaveDeParte } from '../fuentes/tipos'

export type DatosDelRiesgo = {
  /** La deuda de hoy, según los papeles. */
  sueldosImpagos: number
  cotizacionesImpagas: number
  /** Lo que la constructora todavía le debe pagar al contratista. null si no se sabe: se supone que alcanza. */
  porPagar: number | null
  /** Cuántas personas demandan. */
  personas: number
  /** Sueldo bruto mensual promedio. */
  sueldoMensual: number
  mesesEnLaObra: number
  /** Desde el término del contrato hasta que se paga todo. */
  mesesHastaElPago: number
}

/**
 * Lo que muestran los juicios laborales de verdad. Dos estudios sobre datos del Poder Judicial; las
 * páginas y los límites están en contenido/legal/riesgo-de-no-retener.md. No distinguen subcontratación.
 */
export const JUICIOS = {
  /** Causas ordinarias resueltas entre 2023 y 2025, en días corridos desde la demanda. */
  diasHastaElAcuerdo: 169,
  diasHastaLaSentencia: 329,
  /** % de las sentencias del procedimiento ordinario que tardó más de un año. */
  sentenciasDeMasDeUnAno: 32.5,
  /** Despido injustificado, 2015 a 2025: % de las causas que termina en acuerdo y % de sentencias que acoge. */
  terminaEnAcuerdo: 57,
  ganaElTrabajador: 70,
  /** % de las sentencias que condena en costas, y la mediana cuando paga el demandado. */
  condenaEnCostas: 33,
  /** % de las condenas en costas que recae en la empresa. */
  costasContraLaEmpresa: 88.4,
  costasDelDemandado: 450_000,
} as const

/** Lo que ni la ley ni los estudios fijan. No son datos de la obra: en pantalla se dicen como estimados. */
export const SUPUESTOS = {
  mesesEnLaObra: 12,
  sueldoMensual: 750_000,
  /** Reajuste e interés juntos, en % al año. La tasa legal cambia todos los meses. */
  tasaAnual: 8,
  defensa: 2_500_000,
} as const

export type ClaveDeEscenario = 'retener' | 'deuda' | 'demanda' | 'nulidad'
/** `clave` une cada monto con la norma de la que sale: contenido/legal/fuentes-de-retencion.json. */
export type ParteDelRiesgo = { clave: ClaveDeParte | 'sin_cubrir' | 'defensa'; concepto: string; monto: number; fuente: string }
export type Escenario = {
  clave: ClaveDeEscenario
  /** Lo que la constructora pone de su bolsillo, además de lo que le paga al contratista. */
  monto: number
  /** Cuánto menos paga si retiene y con eso paga la deuda. 0 en la alternativa de retener. */
  ahorro: number
  partes: ParteDelRiesgo[]
}

/** Años de servicio que se indemnizan: desde un año, cada año y la fracción superior a seis meses, hasta once. */
export function anosIndemnizables(meses: number): number {
  if (meses < 12) return 0
  return Math.min(11, Math.floor(meses / 12) + (meses % 12 > 6 ? 1 : 0))
}

/**
 * Los escenarios, de menos a más caro. Cada uno incluye el anterior, salvo «retener», que es la
 * alternativa. Sin deuda no hay escenarios: tampoco hay título para retener. Sin cotizaciones
 * impagas no hay despido nulo.
 */
export function estimarRiesgo(d: DatosDelRiesgo): Escenario[] {
  const deuda = d.sueldosImpagos + d.cotizacionesImpagas
  if (deuda <= 0) return []
  const sinCubrir = d.porPagar === null ? 0 : Math.max(0, deuda - d.porPagar)
  const unMes = d.personas * d.sueldoMensual
  const anos = unMes * anosIndemnizables(d.mesesEnLaObra)

  const laDeuda: ParteDelRiesgo[] = [
    { clave: 'deuda', concepto: 'La deuda de hoy', monto: deuda, fuente: 'Código del Trabajo art. 183-B' },
    {
      clave: 'reajustes',
      concepto: 'Reajustes e intereses',
      monto: Math.round((deuda * SUPUESTOS.tasaAnual * d.mesesHastaElPago) / 1200),
      fuente: 'Código del Trabajo art. 63 y Ley 17.322 art. 22; tasa estimada',
    },
  ]
  const laDemanda: ParteDelRiesgo[] = [
    ...laDeuda,
    { clave: 'aviso', concepto: 'Un mes de aviso por persona', monto: unMes, fuente: 'Código del Trabajo art. 162' },
    { clave: 'anos', concepto: 'Años de servicio', monto: anos, fuente: 'Código del Trabajo art. 163' },
    { clave: 'recargo', concepto: 'Recargo de 50 %', monto: Math.round(anos / 2), fuente: 'Código del Trabajo arts. 168 y 171' },
    { clave: 'costas', concepto: 'Costas del trabajador', monto: JUICIOS.costasDelDemandado, fuente: 'Mediana de las condenas en costas, Observatorio Judicial 2026' },
    { clave: 'defensa', concepto: 'Defensa en el juicio', monto: SUPUESTOS.defensa, fuente: 'Monto estimado' },
  ]
  const laNulidad: ParteDelRiesgo[] = [
    ...laDemanda,
    {
      clave: 'sueldos_corren',
      concepto: 'Sueldos hasta que se paguen las cotizaciones',
      monto: unMes * d.mesesHastaElPago,
      fuente: 'Código del Trabajo art. 162 incisos 5 a 7; Corte Suprema, roles 38.399-2024 y 45.107-2026',
    },
  ]

  const escenario = (clave: ClaveDeEscenario, partes: ParteDelRiesgo[]): Escenario => {
    const monto = partes.reduce((total, p) => total + p.monto, 0)
    return { clave, monto, ahorro: clave === 'retener' ? 0 : Math.max(0, monto - sinCubrir), partes: partes.filter((p) => p.monto > 0) }
  }
  const escenarios = [
    escenario('retener', [
      { clave: 'sin_cubrir', concepto: 'Lo que el estado de pago no alcanza a cubrir', monto: sinCubrir, fuente: 'Código del Trabajo art. 183-C' },
    ]),
    escenario('deuda', laDeuda),
  ]
  if (d.personas > 0) {
    escenarios.push(escenario('demanda', laDemanda))
    if (d.cotizacionesImpagas > 0) escenarios.push(escenario('nulidad', laNulidad))
  }
  return escenarios
}

/** Con qué parte la cuenta antes de que alguien cambie un dato: demanda la mitad y el juicio llega a sentencia. */
export const DE_PARTIDA = {
  personas: (trabajadores: number) => Math.ceil(Math.max(1, trabajadores) / 2),
  mesesHastaElPago: Math.round(JUICIOS.diasHastaLaSentencia / 30.4),
} as const

export type EnJuego = { deuda: number; arriesga: number; ahorra: number; sinCubrir: number }

/** Lo que está en juego en una retención, en tres cifras. Es lo mismo que muestra /riesgo al abrirla. */
export function loQueEstaEnJuego(c: { deuda: number; trabajadores: number; sueldoMensual: number }): EnJuego | null {
  const escenarios = estimarRiesgo({
    sueldosImpagos: 0,
    cotizacionesImpagas: c.deuda,
    porPagar: null,
    personas: DE_PARTIDA.personas(c.trabajadores),
    sueldoMensual: c.sueldoMensual,
    mesesEnLaObra: SUPUESTOS.mesesEnLaObra,
    mesesHastaElPago: DE_PARTIDA.mesesHastaElPago,
  })
  const peor = escenarios.at(-1)
  return peor ? { deuda: c.deuda, arriesga: peor.monto, ahorra: peor.ahorro, sinCubrir: escenarios[0]!.monto } : null
}

/** El sueldo que entra en la cuenta: el promedio de los registrados o, si no hay, uno supuesto. Nunca el de una persona. */
export function sueldoPromedio(sueldos: (number | null)[]): { monto: number; supuesto: boolean } {
  const conocidos = sueldos.flatMap((s) => (s ? [s] : []))
  return conocidos.length > 0
    ? { monto: Math.round(conocidos.reduce((a, b) => a + b, 0) / conocidos.length), supuesto: false }
    : { monto: SUPUESTOS.sueldoMensual, supuesto: true }
}

const conPuntos = (entero: number | string) => String(entero).replace(/\B(?=(\d{3})+$)/g, '.')

/** Una estimación no se dice al peso: «$42,5 millones», «$1 millón», «$830.000». */
export function aproximado(monto: number): string {
  const millones = Math.round(monto / 100_000) / 10
  if (millones < 1) return `$${conPuntos(Math.round(monto / 1000) * 1000)}`
  const [entero, decimal] = String(millones).split('.')
  return `$${conPuntos(entero!)}${decimal ? `,${decimal}` : ''} ${millones === 1 ? 'millón' : 'millones'}`
}
