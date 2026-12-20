import { SUELDO_MINIMO } from './fijas'
import { limiteDelMes, nombreDelMes, pesos, type Retencion } from './mes'
import { decidirRetencion, type EstadoDelCertificado } from './retencion'

// Ningún monto se aplica sin que el agente revise antes qué lo sostiene: la ley, el contrato y los
// papeles. Lo decide el código. La regla de fondo es la de retencion.ts; aquí se separa, además, qué
// parte del monto consta en un papel y qué parte es una estimación. POR CONFIRMAR CON EL ABOGADO.

export type Punto = {
  /** `revisar`: la plataforma no lo puede saber y lo mira quien decide. No cambia el resultado. */
  estado: 'cumple' | 'brecha' | 'revisar'
  texto: string
  fuente: string
  /** Dónde se lee completo. */
  enlace?: string
}

export type LineaDelMonto = {
  concepto: string
  dias: number | null
  valorDiario: number | null
  monto: number | null
  /** Si el monto consta en un papel. Lo que no consta no se puede retener. */
  respaldada: boolean
  papel: 'planilla' | 'f30_1'
  /** Qué impide contarla. */
  porque: string | null
}

export type RevisionDelMonto = {
  estado: 'respaldado' | 'con_brechas' | 'sin_respaldo'
  /** Lo más que se puede aplicar con respaldo. null si no hay con qué fijarlo. */
  tope: number | null
  lineas: LineaDelMonto[]
  puntos: Punto[]
}

/** El cálculo lo escribe el código, para que nunca lo haga el modelo. `leerCalculo` lo vuelve a leer. */
export function explicarCalculo({ monto, detalle, deudas }: Retencion): string {
  if (detalle.length === 0 && deudas.length === 0) {
    return 'Sin monto: faltan los papeles con qué calcularlo.'
  }
  const declaradas = deudas.map((d) =>
    d.monto === null
      ? 'Deuda o reclamo que declara el F30-1, sin monto escrito'
      : `Deuda o reclamo que declara el F30-1: ${pesos(d.monto)}`,
  )
  const lineas = detalle.map(({ nombre, dias, valorDiario, estimado }) => {
    const faltan = `${nombre}: ${dias} ${dias === 1 ? 'día' : 'días'} sin cotizar`
    if (valorDiario === null) return faltan
    const origen = estimado
      ? 'promedio diario de la planilla, es una estimación'
      : 'su propio valor diario en la planilla'
    return `${faltan} × ${pesos(valorDiario)} (${origen}) = ${pesos(dias * valorDiario)}`
  })
  const total =
    monto === null
      ? 'Sin monto: los papeles no traen todos los valores con qué calcularlo.'
      : `Total: ${pesos(monto)}. Es una referencia para decidir, no lo que se le debe a cada trabajador.`
  const ambas =
    lineas.length > 0 && declaradas.length > 0
      ? ['La deuda declarada y los días sin cotizar no se suman, porque pueden ser por lo mismo: se toma la mayor.']
      : []
  return [...lineas, ...declaradas, ...ambas, total].join('\n')
}

const enteros = (texto: string) => Number(texto.replaceAll('.', ''))

/** El cálculo tal como quedó escrito en la propuesta, línea por línea, y el total que propuso el agente. */
export function leerCalculo(fundamento: string): { lineas: LineaDelMonto[]; propuesto: number | null } {
  const calculo = fundamento.split(/\n\s*Cálculo:\s*\n/)[1] ?? ''
  const lineas: LineaDelMonto[] = []
  let propuesto: number | null = null
  for (const linea of calculo.split('\n').map((l) => l.trim())) {
    const dias = /^(.+): (\d+) días? sin cotizar(?: × \$([\d.]+) \((.+)\) = \$([\d.]+))?$/.exec(linea)
    const deuda = /^Deuda o reclamo que declara el F30-1(?:: \$([\d.]+)|, sin monto escrito)$/.exec(linea)
    const total = /^Total: \$(\d{1,3}(?:\.\d{3})*)/.exec(linea)
    if (dias) {
      const [, concepto, cuantos, valor, origen, monto] = dias
      const valorDiario = valor ? enteros(valor) : null
      const porque =
        valorDiario === null
          ? 'La planilla no trae el monto.'
          : origen!.startsWith('promedio')
            ? 'No aparece en la planilla: el valor es un promedio de los demás, no consta en un papel.'
            : // Cotizar un mes cuesta bastante menos que el sueldo. Un valor así por día suele ser la renta.
              valorDiario * 30 >= SUELDO_MINIMO
              ? 'El valor por día parece un sueldo, no una cotización. Hay que ver si el sueldo también se debe.'
              : null
      lineas.push({
        concepto: concepto!,
        dias: Number(cuantos),
        valorDiario,
        monto: monto ? enteros(monto) : null,
        respaldada: porque === null,
        papel: 'planilla',
        porque,
      })
    } else if (deuda) {
      const monto = deuda[1] ? enteros(deuda[1]) : null
      lineas.push({
        concepto: 'Deuda que declara el F30-1',
        dias: null,
        valorDiario: null,
        monto,
        respaldada: monto !== null,
        papel: 'f30_1',
        porque: monto === null ? 'El certificado no dice cuánto.' : null,
      })
    } else if (total) propuesto = enteros(total[1]!)
  }
  return { lineas, propuesto }
}

/** Una cláusula del contrato marco tal como la leyó el agente. */
export type Clausula = { texto: string; pagina: number }

export type MontoARevisar = {
  tipo: 'amonestacion' | 'multa' | 'retencion'
  fundamento: string
  hoy: string
  /** AAAA-MM del mes que se cierra. Solo en una retención. */
  periodo: string | null
  /** Lo que sigue abierto del pago de ese mes. */
  abiertas: { regla: string; descripcion: string }[]
  /** Si el F30-1 trae a los trabajadores uno por uno. Con solo totales no acredita a nadie en particular. */
  certificadoConNombres: boolean
  /** Lo que el contrato dice de esa medida. null si el agente no lo leyó. */
  clausula: Clausula | null
  /** Cuántas veces se le avisó antes por escrito al contratista. En una retención, por ese mes. */
  avisosPrevios: number
}

const LEY_TITULO = 'Código del Trabajo, art. 183-C; Decreto 319 de 2006, art. 23'
const LEY_TOPE = 'Código del Trabajo, art. 183-C inc. 3; Dirección del Trabajo, Dictamen N° 3267/69 de 2007'
// Comprobado en Croma el 19 de diciembre de 2026.
const DICTAMEN_DEL_TOPE = 'https://www.dt.gob.cl/legislacion/1624/articles-115926_recurso_pdf.pdf'
const LEY_PENA = 'Código Civil, arts. 1535 y 1545'

function delContrato(clausula: Clausula | null, medida: string): Punto {
  return clausula
    ? { estado: 'cumple', texto: `«${clausula.texto}»`, fuente: `Contrato marco, pág. ${clausula.pagina}` }
    : { estado: 'revisar', texto: `El agente no tiene leída la cláusula ${medida}: revísala en el contrato.`, fuente: 'Contrato marco' }
}

function certificadoSegun({ abiertas, certificadoConNombres }: MontoARevisar): EstadoDelCertificado {
  const hay = (regla: string) => abiertas.some((a) => a.regla === regla)
  if (hay('declara_deuda')) return 'con_deuda'
  if (hay('falta_en_f30_1')) return 'no_nombra_a_todos'
  if (hay('falta_f30_1')) return 'no_llego'
  if (abiertas.some((a) => a.regla === 'papel_no_corresponde' && a.descripcion.includes('F30-1'))) return 'no_corresponde'
  // Que no declare deuda no basta: si no nombra a la gente y la planilla deja días fuera, no los acredita.
  if (!certificadoConNombres && (hay('sin_cotizar') || hay('dias_sin_cotizar'))) return 'no_nombra_a_todos'
  return 'sin_deuda'
}

const TITULO: Record<EstadoDelCertificado, string> = {
  no_llego: 'El F30-1 no llegó dentro del plazo.',
  no_corresponde: 'El F30-1 que llegó es de otro mes, de otra obra o de otra empresa.',
  con_deuda: 'El F30-1 declara una deuda.',
  no_nombra_a_todos: 'El F30-1 no acredita a todos los que trabajaron en la obra.',
  sin_deuda: '',
}

function revisarRetencion(entrada: MontoARevisar): RevisionDelMonto {
  const { fundamento, hoy, periodo, abiertas, clausula } = entrada
  const { lineas } = leerCalculo(fundamento)
  const contrato = delContrato(clausula, 'de retenciones')
  const sinRespaldo = (texto: string, estado: RevisionDelMonto['estado'] = 'sin_respaldo'): RevisionDelMonto => ({
    estado,
    tope: null,
    lineas,
    puntos: [{ estado: 'brecha', texto, fuente: LEY_TITULO }, contrato],
  })
  if (!periodo) return sinRespaldo('No consta de qué mes es ni qué papel falta: sin eso la ley no permite retener.')
  const mes = nombreDelMes(periodo)
  if (abiertas.length === 0) return sinRespaldo(`Ya no queda nada pendiente de ${mes}: sin un incumplimiento la ley no permite retener.`)

  const conPapel = (papel: LineaDelMonto['papel']) =>
    lineas.filter((l) => l.papel === papel && l.respaldada).reduce((suma, l) => suma + l.monto!, 0)
  // No se suman: la deuda declarada puede ser por esos mismos días.
  const consta = Math.max(conPapel('planilla'), conPapel('f30_1'))
  const estado = certificadoSegun(entrada)
  const decision = decidirRetencion({
    hoy,
    plazoDeAcreditacion: limiteDelMes(periodo),
    certificado: { estado, montoDeuda: null },
    sinAcreditar: [],
    deudas: consta > 0 ? [{ concepto: 'cotizaciones', monto: consta, acreedor: 'la institución previsional', documento: 'papeles del mes' }] : [],
    infraccionesDT: [],
    // La plataforma no lleva los estados de pago: lo que queda por pagar lo mira quien decide.
    porPagar: Number.POSITIVE_INFINITY,
    contratoCondicionaElPago: true,
    retenido: null,
    otrosMotivos: [],
  })
  if (decision.decision === 'no_retener') {
    return sinRespaldo(
      estado === 'sin_deuda'
        ? `El F30-1 de ${mes} no declara deuda y nombra a todos. Aunque la planilla no calce, la ley no permite retener: pide que aclaren la diferencia o un F30-1 corregido.`
        : `Todavía está dentro del plazo para acreditar ${mes}.`,
    )
  }

  const puntos: Punto[] = [{ estado: 'cumple', texto: `Hay motivo para retener. ${TITULO[estado]}`, fuente: LEY_TITULO }, contrato]
  const dudosas = lineas.filter((l) => !l.respaldada)
  if (consta > 0) {
    puntos.push({ estado: 'cumple', texto: `${pesos(consta)} constan en los papeles del mes. Es lo más que se puede retener: no se puede pasar de lo adeudado.`, fuente: LEY_TOPE, enlace: DICTAMEN_DEL_TOPE })
  }
  for (const { concepto, monto, porque } of dudosas) {
    puntos.push({ estado: 'brecha', texto: `${concepto}${monto ? `, ${pesos(monto)}` : ''}: ${porque}`, fuente: LEY_TOPE, enlace: DICTAMEN_DEL_TOPE })
  }
  if (lineas.length === 0) {
    puntos.push({ estado: 'brecha', texto: 'Ningún papel dice cuánto se debe. Mientras no llegue, el contrato permite no tramitar el estado de pago.', fuente: 'Contrato marco, cláusula quinta, número 2' })
  }
  // El contrato pide avisar antes; la ley no lo exige para esta retención, así que no la frena.
  puntos.push(
    entrada.avisosPrevios > 0
      ? { estado: 'cumple', texto: `Se le pidió antes por escrito ${entrada.avisosPrevios === 1 ? '1 vez' : `${entrada.avisosPrevios} veces`}.`, fuente: 'Contrato marco, cláusula undécima' }
      : { estado: 'revisar', texto: `No consta un aviso escrito por ${mes}, y el contrato lo pide. Avísale antes de aplicarla.`, fuente: 'Contrato marco, cláusula undécima' },
  )
  puntos.push(
    { estado: 'revisar', texto: 'Que al contratista le quede por pagar al menos ese monto: la plataforma no lleva los estados de pago.', fuente: LEY_TITULO },
    { estado: 'revisar', texto: 'Lo retenido se paga al trabajador o a la institución previsional. No se guarda ni se usa para multas.', fuente: 'Código del Trabajo, art. 183-C inc. 3' },
  )
  return { estado: dudosas.length === 0 && consta > 0 ? 'respaldado' : 'con_brechas', tope: consta > 0 ? consta : null, lineas, puntos }
}

export function revisarMonto(entrada: MontoARevisar): RevisionDelMonto {
  if (entrada.tipo === 'retencion') return revisarRetencion(entrada)
  const contrato = delContrato(entrada.clausula, 'de multas y amonestaciones')
  const aviso: Punto =
    entrada.avisosPrevios > 0
      ? { estado: 'cumple', texto: `Se le avisó antes por escrito ${entrada.avisosPrevios === 1 ? '1 vez' : `${entrada.avisosPrevios} veces`}.`, fuente: 'Contrato marco, cláusula undécima' }
      : { estado: 'brecha', texto: 'No consta un aviso previo por escrito, y el contrato lo pide.', fuente: 'Contrato marco, cláusula undécima' }
  if (entrada.tipo === 'amonestacion') {
    return { estado: aviso.estado === 'cumple' ? 'respaldado' : 'con_brechas', tope: null, lineas: [], puntos: [contrato, aviso] }
  }
  // Una multa vale lo que se pactó: sin los días y sin la UF de esos días no hay monto que sostener.
  return {
    estado: 'sin_respaldo',
    tope: null,
    lineas: [],
    puntos: [
      { estado: 'revisar', texto: 'La ley no fija el monto de una multa entre empresas: vale lo que pactaron en el contrato.', fuente: LEY_PENA },
      contrato,
      aviso,
      { estado: 'brecha', texto: 'No consta qué días y qué personas se multan, ni el valor de la UF de esos días.', fuente: 'Contrato marco, cláusula undécima' },
    ],
  }
}

/** Si un monto se puede aprobar. Una amonestación no lleva monto y no se frena por esto. */
export function sePuedeAplicar(revision: RevisionDelMonto, monto: number | null): boolean {
  if (monto === null) return revision.estado !== 'sin_respaldo'
  return revision.tope !== null && monto > 0 && monto <= revision.tope
}
