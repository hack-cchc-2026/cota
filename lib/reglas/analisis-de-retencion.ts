import { limiteDelMes, nombreDelMes, pesos, type ReglaDelMes } from './mes'
import {
  decidirRetencion,
  type DecisionDeRetencion,
  type EstadoDelCertificado,
  type ResultadoDeRetencion,
} from './retencion'
import type { ClaveDeCriterio } from '../fuentes/tipos'

// El análisis que ve quien decide una retención: siete criterios que se responden con los papeles
// de la obra, cada uno con su explicación. La decisión sigue siendo de decidirRetencion; aquí se
// cuenta en simple. Las fuentes de cada criterio: contenido/legal/fuentes-de-retencion.json.

export type HechosDelMes = {
  hoy: string
  /** AAAA-MM. null si la propuesta no dice de qué mes es. */
  periodo: string | null
  /** Los problemas del mes que siguen abiertos. */
  hallazgos: { regla: ReglaDelMes; descripcion: string }[]
  /** Lo que propuso el agente. */
  monto: number | null
  /** Si el certificado declara esa deuda con su monto. Los días por valor diario son una estimación. */
  montoEnUnPapel: boolean
  /** Si el contrato marco pide el certificado para tramitar el estado de pago. */
  contratoPideElCertificado: boolean
  /** Ya se aprobó retener. */
  aprobada: boolean
}

/** Lo que la obra no tiene registrado y responde quien mira. */
export type RespuestasDeQuienDecide = {
  /** Cuánto queda por pagarle al contratista. null si no lo ha dicho. */
  porPagar: number | null
  /** Si la Dirección del Trabajo informó una infracción por sueldos, cotizaciones o indemnizaciones. */
  infraccionDeLaDT: boolean
}

export type Criterio = {
  clave: ClaveDeCriterio
  /** Lo que tiene que pasar para poder retener. */
  nombre: string
  estado: 'cumple' | 'no_cumple' | 'por_revisar'
  /** El dato de la obra, en una línea. */
  dato: string
  /** Por qué importa. Solo se ve al abrir el criterio. */
  analisis: string
  /** Los papeles o registros que lo muestran. */
  hechos: string[]
}

export type AnalisisDeRetencion = {
  decision: DecisionDeRetencion
  titulo: string
  que: string
  monto: number | null
  criterios: Criterio[]
  pasos: string[]
}

export function estadoDelCertificado(hallazgos: HechosDelMes['hallazgos']): EstadoDelCertificado {
  const hay = (regla: ReglaDelMes) => hallazgos.some((h) => h.regla === regla)
  if (hay('declara_deuda')) return 'con_deuda'
  if (hay('falta_f30_1')) return 'no_llego'
  if (hay('papel_no_corresponde')) return 'no_corresponde'
  if (hay('falta_en_f30_1')) return 'no_nombra_a_todos'
  return 'sin_deuda'
}

const CERTIFICADO: Record<EstadoDelCertificado, string> = {
  no_llego: 'El certificado F30-1 no ha llegado.',
  no_corresponde: 'Llegó un papel que no es de esta obra, de este mes o de esta empresa.',
  con_deuda: 'El certificado F30-1 declara una deuda.',
  no_nombra_a_todos: 'El certificado F30-1 no nombra a todos los que trabajaron.',
  sin_deuda: 'El certificado F30-1 no declara deudas.',
}
const DEL_CERTIFICADO = new Set<ReglaDelMes>(['falta_f30_1', 'papel_no_corresponde', 'declara_deuda', 'falta_en_f30_1'])
const DE_LA_GENTE = new Set<ReglaDelMes>(['sin_cotizar', 'dias_sin_cotizar', 'dias_sin_pagar', 'falta_en_f30_1'])

const fecha = (dia: string) => dia.split('-').reverse().join('-')

export function analizarRetencion(h: HechosDelMes, r: RespuestasDeQuienDecide): AnalisisDeRetencion {
  const certificado = estadoDelCertificado(h.hallazgos)
  const plazo = h.periodo ? limiteDelMes(h.periodo) : null
  const monto = h.monto !== null && h.monto > 0 ? h.monto : null
  const enPapel = monto !== null && h.montoEnUnPapel
  const resultado: ResultadoDeRetencion = decidirRetencion({
    hoy: h.hoy,
    plazoDeAcreditacion: plazo,
    certificado: { estado: certificado, montoDeuda: null },
    sinAcreditar: [],
    deudas: enPapel
      ? [{ concepto: 'cotizaciones', monto, acreedor: 'las personas y las instituciones que nombra', documento: 'certificado F30-1' }]
      : [],
    infraccionesDT: r.infraccionDeLaDT ? [{ concepto: 'cotizaciones', monto: null }] : [],
    // Sin respuesta se supone que alcanza; el criterio «saldo» dice que falta el dato.
    porPagar: r.porPagar ?? Number.MAX_SAFE_INTEGER,
    contratoCondicionaElPago: h.contratoPideElCertificado,
    retenido: h.aprobada && monto !== null ? { monto, pagadoAlAcreedor: 0 } : null,
    otrosMotivos: [],
  })

  const sinAcreditar = certificado !== 'sin_deuda'
  // Un certificado con deuda, o que no nombra a todos, ya muestra el problema: no hay que esperar.
  const espera = certificado === 'no_llego' || certificado === 'no_corresponde'
  const vencido = plazo !== null && h.hoy > plazo
  const descripciones = (reglas: Set<ReglaDelMes>) => h.hallazgos.filter((x) => reglas.has(x.regla)).map((x) => x.descripcion)
  const gente = descripciones(DE_LA_GENTE)

  const criterios: Criterio[] = [
    {
      clave: 'acreditacion',
      nombre: 'El contratista no demostró estar al día',
      estado: sinAcreditar || r.infraccionDeLaDT ? 'cumple' : 'no_cumple',
      dato: r.infraccionDeLaDT && !sinAcreditar ? 'La Dirección del Trabajo informó una infracción.' : CERTIFICADO[certificado],
      analisis:
        sinAcreditar || r.infraccionDeLaDT
          ? 'Este es el motivo que permite retener. Sin él, retener no tiene respaldo y la constructora queda en falta con el contratista.'
          : 'Un certificado sin deudas, de esta obra y este mes, acredita el cumplimiento. Si la planilla no calza, hay que preguntarle al contratista, pero eso no basta para retener.',
      hechos: descripciones(DEL_CERTIFICADO),
    },
    {
      clave: 'plazo',
      nombre: 'Ya venció el plazo para demostrarlo',
      estado: !sinAcreditar || !espera || r.infraccionDeLaDT || vencido ? 'cumple' : plazo === null ? 'por_revisar' : 'no_cumple',
      dato:
        sinAcreditar && !espera
          ? 'No hay que esperar: el certificado ya muestra el problema.'
          : plazo === null
            ? 'No se sabe de qué mes es.'
            : `${vencido ? 'Venció' : 'Vence'} el ${fecha(plazo)}.`,
      analisis:
        'La ley dice "oportunamente", pero no fija el día: lo fija el contrato marco. Aquí se usa el día 10 del mes siguiente. Si el papel no ha llegado y el plazo sigue corriendo, corresponde pedirlo y no pagar todavía.',
      hechos: h.periodo ? [`Papeles de ${nombreDelMes(h.periodo)}.`] : [],
    },
    {
      clave: 'monto',
      nombre: 'El monto está en un papel',
      estado: enPapel ? 'cumple' : 'por_revisar',
      dato: enPapel
        ? `El certificado declara ${pesos(monto)}.`
        : monto !== null
          ? `${pesos(monto)} es una estimación del agente.`
          : 'Todavía no hay monto.',
      analisis: enPapel
        ? 'Se retiene solo lo que se debe. Retener de más no tiene respaldo, aunque el contratista esté en falta.'
        : 'La estimación multiplica los días sin cotizar por el valor diario de la planilla. Sirve para dimensionar, no para descontar: puede ser más de lo que se debe. Pide la planilla de cotizaciones o las liquidaciones.',
      hechos: [],
    },
    {
      clave: 'concepto',
      nombre: 'Es por sueldos, cotizaciones o indemnizaciones',
      estado: 'cumple',
      dato: 'Sale del cruce de cotizaciones del mes.',
      analisis: 'Las multas del contrato, los atrasos y los defectos de la obra nunca se descuentan por esta vía. Tienen que ir aparte.',
      hechos: [],
    },
    {
      clave: 'obra',
      nombre: 'Es de gente que trabajó en esta obra',
      estado: gente.length > 0 ? 'cumple' : 'por_revisar',
      dato: gente.length > 0 ? 'Son personas con asistencia en la obra ese mes.' : 'Falta saber a quiénes corresponde la deuda.',
      analisis:
        gente.length > 0
          ? 'La asistencia de la obra muestra que trabajaron aquí ese mes. La constructora no responde por otras obras del contratista.'
          : 'Un certificado puede mostrar una deuda sin decir de quién es. Antes de retener, pide la nómina y compárala con la asistencia de la obra.',
      hechos: gente,
    },
    {
      clave: 'saldo',
      nombre: 'Queda plata por pagarle al contratista',
      estado: r.porPagar === null ? 'por_revisar' : r.porPagar > 0 ? 'cumple' : 'no_cumple',
      dato:
        r.porPagar === null
          ? 'La plataforma no tiene este dato. Escríbelo aquí.'
          : r.porPagar === 0
            ? 'No queda nada por pagarle.'
            : monto !== null && r.porPagar < monto
              ? `Quedan ${pesos(r.porPagar)}: no alcanza para todo.`
              : `Quedan ${pesos(r.porPagar)}.`,
      analisis:
        'Se retiene de lo que la constructora todavía le debe al contratista. Si ya pagó todo, puede pagar la deuda directamente y después cobrársela.',
      hechos: [],
    },
    {
      clave: 'destino',
      nombre: 'Lo retenido se va a pagar a quien corresponde',
      estado: 'por_revisar',
      dato: h.aprobada ? 'Ya se aprobó retener: falta pagar.' : 'Es obligatorio después de retener.',
      analisis:
        'Retener no es guardar la plata. Si se retiene y no se paga, se pierde la ventaja: la constructora responde junto con el contratista y no después de él. A cada trabajador se le paga con recibo, y a las instituciones previsionales, con comprobante.',
      hechos: [],
    },
  ]

  return { decision: resultado.decision, ...contar(resultado, monto, r.porPagar === null), monto: resultado.monto, criterios, pasos: resultado.pasos }
}

function contar({ decision, monto }: ResultadoDeRetencion, estimado: number | null, sinSaldo: boolean): { titulo: string; que: string } {
  const cuanto = monto === null ? '' : ` ${pesos(monto)}`
  switch (decision) {
    case 'retener':
      return {
        titulo: `Se puede retener${cuanto}`,
        que: sinSaldo
          ? 'Solo ese monto, y si todavía queda algo por pagarle al contratista.'
          : monto !== null && estimado !== null && monto < estimado
            ? `Es todo lo que queda por pagar y no alcanza: faltan ${pesos(estimado - monto)}.`
            : 'Solo ese monto, antes de pagar. El resto se le paga al contratista.',
      }
    case 'pagar_lo_retenido':
      return { titulo: `Ahora hay que pagar${cuanto}`, que: 'La retención ya está aprobada. Falta pagarla a los trabajadores y a las instituciones previsionales.' }
    case 'liberar':
      return { titulo: `Hay que devolver${cuanto}`, que: 'El contratista ya demostró que está al día, así que no queda motivo para retener.' }
    case 'suspender_pago_por_contrato':
      return {
        titulo: 'No pagues todavía, falta el papel con el monto',
        que: `El contrato permite no tramitar el estado de pago sin el certificado.${estimado === null ? '' : ` Los ${pesos(estimado)} del agente son una estimación.`}`,
      }
    case 'pagar_por_subrogacion':
      return { titulo: 'No queda pago del que retener', que: 'La constructora puede pagar la deuda directamente y después cobrársela al contratista.' }
    case 'no_retener':
      return { titulo: 'Hoy no se puede retener', que: 'Falta una condición que pide la ley. Mira abajo cuál.' }
    case 'revisar_con_abogado':
      return { titulo: 'Revísalo con tu abogado antes de retener', que: 'Hay un motivo para retener, pero falta un dato que la ley exige.' }
  }
}
