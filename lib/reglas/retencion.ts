import { normalizar } from './texto'

// Cuándo retener del estado de pago del contratista. Todo esto es código: el modelo no decide si
// corresponde retener ni cuánto; solo lo cuenta. La regla viene de contenido/legal/retencion.md,
// verificada en LeyChile el 2026-12-19 (Código del Trabajo arts. 183-B, 183-C y 183-D; Decreto 319
// de 2006, arts. 7, 8, 22 y 23; Código Civil art. 1552). POR CONFIRMAR CON EL ABOGADO.
//
// Lo que da certeza: el Decreto 319, art. 23, dice que la retención "sólo podrá hacerse efectivo"
// en dos casos (el contratista no acreditó a tiempo y en la forma el cumplimiento íntegro, o la
// Dirección del Trabajo notificó infracciones de remuneraciones, cotizaciones o indemnizaciones) y
// que "no podrá tener un fundamento o título distinto". Fuera de esos casos no se retiene.

export type Concepto = 'remuneraciones' | 'cotizaciones' | 'indemnizaciones'

/** Qué pasó con el certificado de cumplimiento (F30-1 o el de una entidad verificadora). */
export type EstadoDelCertificado =
  | 'no_llego'
  /** Es de otra obra, otro mes u otra empresa: no acredita "en la forma" del reglamento. */
  | 'no_corresponde'
  | 'con_deuda'
  /** Llegó sin deuda, pero no nombra a todos los que trabajaron en la obra ese mes. */
  | 'no_nombra_a_todos'
  | 'sin_deuda'

export type DeudaDocumentada = {
  concepto: Concepto
  monto: number
  /** Trabajador o institución previsional a quien se le paga lo retenido. */
  acreedor: string
  /** El papel donde consta el monto: certificado, planilla, liquidación, finiquito. */
  documento: string
}

export type EntradaDeRetencion = {
  hoy: string
  /** Último día para acreditar, según el contrato marco (hoy, el día 10). null si no lo fija. */
  plazoDeAcreditacion: string | null
  certificado: { estado: EstadoDelCertificado; montoDeuda: number | null }
  /** Trabajaron en la obra el mes y el certificado no los cubre. */
  sinAcreditar: string[]
  /** Deudas con su monto y su papel. El agente no calcula sueldos: si no hay papel, no hay monto. */
  deudas: DeudaDocumentada[]
  /** Infracciones que la Dirección del Trabajo notificó a la constructora (183-C inc. final). */
  infraccionesDT: { concepto: Concepto | 'otra'; monto: number | null }[]
  /** Lo que la constructora todavía le debe pagar al contratista: estados de pago no pagados. */
  porPagar: number
  /** Si el contrato marco dice que el estado de pago no se tramita sin el certificado. */
  contratoCondicionaElPago: boolean
  /**
   * Lo ya retenido por este mismo período y cuánto de eso se pagó al acreedor. Solo cuenta como
   * pagado lo que tiene comprobante: recibo firmado por el trabajador o comprobante de la AFP.
   */
  retenido: { monto: number; pagadoAlAcreedor: number } | null
  /** Otros motivos que alguien quiere usar para retener (multas, calidad, atrasos). */
  otrosMotivos: string[]
}

export type DecisionDeRetencion =
  /** Hay título legal, monto en un papel y plata por pagar: retener antes de pagar. */
  | 'retener'
  /** Ya se retuvo y falta pagarle al trabajador o a la institución: es obligatorio. */
  | 'pagar_lo_retenido'
  /** Hay título, pero no se sabe el monto: el contrato permite no tramitar el pago mientras falte el papel. */
  | 'suspender_pago_por_contrato'
  /** Hay título y monto, pero no queda nada por pagar al contratista de dónde retener. */
  | 'pagar_por_subrogacion'
  /** El contratista acreditó después: la retención se quedó sin título. */
  | 'liberar'
  /** No hay título legal: retener sería ilegal. */
  | 'no_retener'
  /** Falta un dato que la ley deja al contrato o hay una zona gris. */
  | 'revisar_con_abogado'

export type Certeza = 'ley' | 'reglamento' | 'contrato' | 'jurisprudencia' | 'criterio'

export type Fundamento = { texto: string; fuente: string; certeza: Certeza }

export type ResultadoDeRetencion = {
  decision: DecisionDeRetencion
  /** La certeza más débil entre los fundamentos que sostienen la decisión. */
  certeza: Certeza
  /** Cuánto retener o pagar. null si no corresponde o no hay papel con qué fijarlo. */
  monto: number | null
  baseDelMonto: string | null
  fundamentos: Fundamento[]
  pasos: string[]
  advertencias: string[]
  /** Los otros motivos, con por qué no sirven para la retención legal. */
  noSirven: string[]
}

const F = {
  titulo: {
    texto:
      'La retención solo procede si el contratista no acreditó a tiempo y en la forma el cumplimiento íntegro, o si la Dirección del Trabajo notificó infracciones de remuneraciones, cotizaciones o indemnizaciones. No puede tener otro título.',
    fuente: 'Decreto 319 de 2006, art. 23; Código del Trabajo art. 183-C inc. 3',
    certeza: 'reglamento',
  },
  forma: {
    texto:
      'El cumplimiento se acredita con el certificado de la Inspección del Trabajo o de una entidad verificadora, para la obra y el período.',
    fuente: 'Código del Trabajo art. 183-C inc. 2; Decreto 319, arts. 7, 8 y 22',
    certeza: 'ley',
  },
  subsidiaria: {
    texto:
      'Si la constructora hace efectivos los derechos de información y de retención, responde solo si el contratista no paga (subsidiaria). Si no, responde por todo junto con él (solidaria).',
    fuente: 'Código del Trabajo arts. 183-B y 183-D',
    certeza: 'ley',
  },
  monto: {
    texto:
      'Se retiene "el monto de que es responsable": lo que el contratista debe a sus trabajadores por remuneraciones, cotizaciones e indemnizaciones del tiempo que trabajaron en la obra. No más.',
    fuente: 'Código del Trabajo arts. 183-B y 183-C inc. 3',
    certeza: 'ley',
  },
  pagar: {
    texto: 'Quien retiene "estará obligado a pagar con ella al trabajador o institución previsional acreedora".',
    fuente: 'Código del Trabajo art. 183-C inc. 3',
    certeza: 'ley',
  },
  noPagar: {
    texto:
      'La Corte Suprema ha resuelto que quien retiene y no le paga al acreedor pasa de responder en forma subsidiaria a responder en forma solidaria.',
    fuente: 'Corte Suprema, roles 3.293-2022 y 53.995-2024',
    certeza: 'jurisprudencia',
  },
  subrogacion: {
    texto: 'La constructora puede pagar por subrogación al trabajador o a la institución previsional.',
    fuente: 'Código del Trabajo art. 183-C inc. 4',
    certeza: 'ley',
  },
  contrato: {
    texto:
      'El contrato marco dice que el estado de pago no se tramita sin el certificado. Mientras el contratista no cumpla, la constructora no está en mora por no pagar.',
    fuente: 'Contrato marco, cláusula quinta n.º 2; Código Civil art. 1552',
    certeza: 'contrato',
  },
  dt: {
    texto:
      'La Dirección del Trabajo notificó infracciones al contratista. Para retener solo cuentan las de remuneraciones, cotizaciones e indemnizaciones.',
    fuente: 'Código del Trabajo arts. 183-C inc. final y 183-D inc. 2; Decreto 319, art. 23',
    certeza: 'reglamento',
  },
} satisfies Record<string, Fundamento>

/** Por qué se puede retener, para citarlo en la propuesta. La regla sigue por confirmar con el abogado. */
export const TITULO_DE_LA_RETENCION = F.titulo

const ORDEN: Certeza[] = ['ley', 'reglamento', 'contrato', 'jurisprudencia', 'criterio']
const masDebil = (fs: Fundamento[]): Certeza =>
  fs.reduce<Certeza>((peor, f) => (ORDEN.indexOf(f.certeza) > ORDEN.indexOf(peor) ? f.certeza : peor), 'ley')

const NO_SIRVE =
  'no sirve para la retención legal: el Decreto 319, art. 23, solo la permite por remuneraciones, cotizaciones e indemnizaciones. Se cobra por otra vía del contrato (multa, garantía), nunca de lo retenido para los trabajadores.'

/** Si el contratista no acreditó el cumplimiento íntegro, y por qué. null si acreditó. */
function faltaAcreditar(e: EntradaDeRetencion): string | null {
  const { estado } = e.certificado
  if (estado === 'con_deuda') return 'El certificado declara una deuda.'
  if (estado === 'no_corresponde') return 'El certificado no es de esta obra, de este mes o de esta empresa.'
  if (estado === 'no_llego') return 'El certificado no llegó.'
  if (estado === 'no_nombra_a_todos' || e.sinAcreditar.length > 0) {
    const quienes = e.sinAcreditar.length > 0 ? `: ${e.sinAcreditar.join(', ')}` : ''
    return `El certificado no cubre a todos los que trabajaron en la obra${quienes}.`
  }
  return null
}

export function decidirRetencion(e: EntradaDeRetencion): ResultadoDeRetencion {
  const noSirven = e.otrosMotivos.map((m) => `${m}: ${NO_SIRVE}`)
  const advertencias: string[] = []
  const falla = faltaAcreditar(e)
  // Un certificado con deuda o que no cubre a todos ya muestra que no hubo cumplimiento íntegro;
  // si no llegó o no corresponde, cuenta desde que vence el plazo para acreditar.
  const esperaElPlazo = e.certificado.estado === 'no_llego' || e.certificado.estado === 'no_corresponde'
  const vencido = e.plazoDeAcreditacion !== null && e.hoy > e.plazoDeAcreditacion
  const infracciones = e.infraccionesDT.filter((i) => i.concepto !== 'otra')
  if (e.infraccionesDT.some((i) => i.concepto === 'otra')) {
    noSirven.push(`Infracción notificada por la DT que no es de remuneraciones, cotizaciones ni indemnizaciones: ${NO_SIRVE}`)
  }

  const resultado = (
    decision: DecisionDeRetencion,
    fundamentos: Fundamento[],
    pasos: string[],
    monto: number | null = null,
    baseDelMonto: string | null = null,
  ): ResultadoDeRetencion => ({
    decision,
    certeza: masDebil(fundamentos),
    monto,
    baseDelMonto,
    fundamentos,
    pasos,
    advertencias,
    noSirven,
  })

  // 1. Lo ya retenido: pagarlo o liberarlo.
  if (e.retenido && e.retenido.monto > e.retenido.pagadoAlAcreedor) {
    const saldo = e.retenido.monto - e.retenido.pagadoAlAcreedor
    if (!falla && infracciones.length === 0) {
      return resultado(
        'liberar',
        [F.titulo, F.forma],
        [
          'El contratista acreditó el cumplimiento íntegro: la retención ya no tiene título.',
          `Devolver ${pesos(saldo)} al contratista, salvo que alguien ya haya pagado al acreedor con esa plata.`,
          'Dejar por escrito la fecha del certificado que acreditó y la fecha de la devolución.',
        ],
        saldo,
        'Saldo retenido que no se pagó al acreedor.',
      )
    }
    advertencias.push(
      'Mientras lo retenido no se pague al acreedor, la constructora arriesga responder de forma solidaria.',
    )
    return resultado(
      'pagar_lo_retenido',
      [F.pagar, F.noPagar, F.subsidiaria],
      [
        `Pagar ${pesos(saldo)} al trabajador o a la institución previsional que figura como acreedora en el papel.`,
        'A cada trabajador, contra su liquidación y con recibo firmado; mejor en un pago conjunto con el contratista presente. A la AFP, con el comprobante de pago.',
        'Guardar cada comprobante: sin comprobante, lo retenido se cuenta como no pagado.',
        'Avisar al contratista qué se pagó, a quién y por qué.',
        'No usar esta plata para multas ni para la garantía.',
      ],
      saldo,
      'Saldo retenido que no se pagó al acreedor.',
    )
  }

  // 2. Sin título legal no se retiene.
  if (!falla && infracciones.length === 0) {
    return resultado(
      'no_retener',
      [F.titulo, F.forma],
      ['El contratista acreditó el cumplimiento íntegro para la obra y el mes: se paga el estado de pago.'],
    )
  }

  // 3. Hay una falla de acreditación, pero falta saber si venció el plazo.
  if (falla && infracciones.length === 0 && esperaElPlazo && !vencido) {
    if (e.plazoDeAcreditacion === null) {
      advertencias.push('La ley exige acreditar "oportunamente" y no fija el plazo: lo fija el contrato marco.')
      return resultado(
        'revisar_con_abogado',
        [F.titulo, F.forma],
        ['Fijar en el contrato marco hasta qué día se acredita cada mes.', 'No pagar el estado de pago sin el certificado.'],
      )
    }
    return resultado(
      'no_retener',
      [F.titulo],
      [
        `${falla} Todavía está dentro del plazo (hasta el ${e.plazoDeAcreditacion}): pedirlo y recordarlo.`,
        'No pagar el estado de pago antes de que llegue el certificado o venza el plazo.',
      ],
    )
  }

  // 4. Hay título. El monto sale de los papeles, en este orden.
  const fundamentos: Fundamento[] = [F.titulo, ...(infracciones.length > 0 ? [F.dt] : []), F.monto, F.pagar, F.subsidiaria]
  let monto: number | null = null
  let base: string | null = null
  if (e.deudas.length > 0) {
    monto = e.deudas.reduce((total, d) => total + d.monto, 0)
    base = `Deudas que constan en papeles: ${e.deudas.map((d) => `${d.concepto} con ${d.acreedor}, ${pesos(d.monto)} (${d.documento})`).join('; ')}.`
  } else if (e.certificado.estado === 'con_deuda' && e.certificado.montoDeuda) {
    monto = e.certificado.montoDeuda
    base = `Monto de la deuda que declara el certificado: ${pesos(monto)}.`
  } else if (infracciones.length > 0 && infracciones.every((i) => i.monto !== null)) {
    monto = infracciones.reduce((total, i) => total + i.monto!, 0)
    base = `Monto de las infracciones notificadas por la Dirección del Trabajo: ${pesos(monto)}.`
  }

  if (monto === null || monto <= 0) {
    if (e.contratoCondicionaElPago && falla) {
      return resultado(
        'suspender_pago_por_contrato',
        [F.contrato, F.titulo, F.subsidiaria],
        [
          `${falla} No se sabe cuánto se debe: no tramitar el estado de pago, como dice el contrato.`,
          'Pedir por escrito al contratista el certificado y, si hay deuda, la planilla y las liquidaciones de las personas afectadas, con plazo.',
          'Con el monto en un papel, retener solo eso y pagar el resto del estado de pago.',
        ],
      )
    }
    advertencias.push(
      'Retener una estimación sin papel puede exceder "el monto de que es responsable" y dejar a la constructora en mora con el contratista.',
    )
    return resultado(
      'revisar_con_abogado',
      [F.titulo, F.monto],
      [
        `${falla ?? 'La Dirección del Trabajo notificó infracciones sin monto.'} Falta el papel con el monto adeudado.`,
        'Pedir la planilla de cotizaciones y las liquidaciones de las personas afectadas.',
        'Agregar al contrato marco que el estado de pago no se tramita sin el certificado.',
      ],
    )
  }

  if (e.porPagar <= 0) {
    advertencias.push(
      'Sin plata por pagar no hay de dónde retener. Pagar por subrogación protege al trabajador, pero la ley liga la responsabilidad subsidiaria a la retención: revisar con el abogado.',
    )
    return resultado(
      'pagar_por_subrogacion',
      [F.titulo, F.monto, F.subrogacion, F.subsidiaria],
      [
        `Se deben ${pesos(monto)} y no queda estado de pago pendiente.`,
        'Revisar si hay retención de garantía disponible según el contrato (cláusula novena n.º 4).',
        'Evaluar pagar por subrogación al acreedor y repetir contra el contratista.',
      ],
      monto,
      base,
    )
  }

  const aRetener = Math.min(monto, e.porPagar)
  if (monto > e.porPagar) {
    advertencias.push(
      `La deuda (${pesos(monto)}) supera lo que queda por pagar (${pesos(e.porPagar)}). La diferencia se cubre con la garantía, si el contrato lo permite, o por subrogación.`,
    )
  }
  if (e.certificado.estado === 'no_llego' && e.deudas.length > 0) {
    advertencias.push('El monto sale de las planillas, no de un certificado: avisar al contratista que puede acreditar y liberar.')
  }
  return resultado(
    'retener',
    fundamentos,
    [
      `${falla ?? 'La Dirección del Trabajo notificó infracciones al contratista.'} Retener ${pesos(aRetener)} del estado de pago antes de pagarlo.`,
      'Pagar al contratista el resto del estado de pago. Retener de más no tiene título.',
      'Avisar por escrito al contratista: monto, título (art. 183-C), papel que lo respalda y plazo para acreditar.',
      'Con lo retenido, pagar a cada trabajador contra su liquidación y con recibo firmado (mejor en un pago conjunto con el contratista presente), y a la AFP con comprobante. Retener no es guardar la plata.',
      'Si el contratista acredita el pago antes, liberar la retención.',
    ],
    aRetener,
    base,
  )
}

const pesos = (monto: number) => `$${String(Math.round(monto)).replace(/\B(?=(\d{3})+$)/g, '.')}`

/**
 * La cláusula del contrato marco que permite retener del estado de pago, para citarla en la
 * propuesta. Se busca entre lo que leyó el lector: si no está, la propuesta se sostiene en la ley.
 */
export function clausulaDeRetencion(
  reglas: {
    datos: { campo: string; texto: string; pagina: number }[]
    condiciones: { texto: string; pagina: number }[]
  } | null,
): { texto: string; pagina: number } | null {
  if (!reglas) return null
  // Primero lo que el lector anotó como regla de retenciones; después, cualquier cláusula que la nombre.
  const todas = [...reglas.datos.filter((d) => d.campo === 'retenciones'), ...reglas.condiciones, ...reglas.datos]
  const esDeRetencion = (texto: string) => {
    const t = normalizar(texto)
    return /\bRETEN(ER|CION)\b/.test(t) && /ESTADO DE PAGO/.test(t) && !/GARANTIA DE CORRECTA EJECUCION/.test(t)
  }
  const encontrada =
    todas.find((c) => esDeRetencion(c.texto) && /COTIZ/.test(normalizar(c.texto))) ??
    todas.find((c) => esDeRetencion(c.texto))
  return encontrada ? { texto: encontrada.texto, pagina: encontrada.pagina } : null
}
