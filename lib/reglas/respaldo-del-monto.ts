import { analizarRetencion, type AnalisisDeRetencion, type HechosDelMes } from './analisis-de-retencion'
import { pesos } from './mes'

// Ningún monto se aplica sin que el agente revise antes qué lo sostiene: la ley, el contrato y los
// papeles. Lo decide el código. En una retención manda el análisis del área legal
// (analisis-de-retencion.ts), el mismo de la pantalla /riesgo, para que las dos digan lo mismo.
// Todo sigue POR CONFIRMAR CON EL ABOGADO.

export type Punto = {
  /** `brecha`: falta, y sin eso el monto no se sostiene. `revisar`: lo mira quien decide, porque la plataforma no lo puede saber. */
  estado: 'cumple' | 'brecha' | 'revisar'
  texto: string
  detalle?: string
  fuentes: { nombre: string; enlace: string | null }[]
}

export type RevisionDelMonto = {
  estado: 'respaldado' | 'con_brechas' | 'sin_respaldo'
  /** La conclusión, en una línea. */
  titulo: string
  que: string
  /** Lo más que se puede aplicar con respaldo. null si no hay con qué fijarlo. */
  tope: number | null
  /**
   * Lo más que se deja aprobar. Puede pasar del tope hasta lo que calculó el agente: esa parte es una
   * estimación, se advierte y la decide una persona. null si no hay motivo legal o no hay cálculo.
   */
  limite: number | null
  puntos: Punto[]
}

/** Una cláusula del contrato marco tal como la leyó el agente. */
export type Clausula = { texto: string; pagina: number }

/** El total que propuso el agente y la parte que declara el propio F30-1, según el cálculo escrito en la propuesta. */
export function leerCalculo(fundamento: string): { propuesto: number | null; declarado: number } {
  const enteros = (texto: string) => Number(texto.replaceAll('.', ''))
  const calculo = fundamento.split(/\n\s*Cálculo:\s*\n/)[1] ?? ''
  const total = /^\s*Total: \$(\d{1,3}(?:\.\d{3})*)/m.exec(calculo)
  return {
    propuesto: total ? enteros(total[1]!) : null,
    declarado: [...calculo.matchAll(/que declara el F30-1: \$(\d{1,3}(?:\.\d{3})*)/g)].reduce((suma, [, cifra]) => suma + enteros(cifra!), 0),
  }
}

export type MontoARevisar = {
  tipo: 'amonestacion' | 'multa' | 'retencion'
  fundamento: string
  /** Lo que se sabe del mes. Solo cuenta en una retención. */
  mes: Pick<HechosDelMes, 'hoy' | 'periodo' | 'hallazgos' | 'contratoPideElCertificado'>
  /** Lo que el contrato dice de esa medida. null si el agente no lo leyó. */
  clausula: Clausula | null
  /** Cuántas veces se le avisó antes por escrito al contratista. En una retención, por ese mes. */
  avisosPrevios: number
}

const DEL_CONTRATO = { nombre: 'Contrato marco', enlace: null }
const DE_LAS_MEDIDAS = { nombre: 'Contrato marco, cláusula undécima', enlace: null }

function delContrato(clausula: Clausula | null, medida: string): Punto {
  return clausula
    ? { estado: 'cumple', texto: `El contrato dice: «${clausula.texto}»`, fuentes: [{ nombre: `Contrato marco, pág. ${clausula.pagina}`, enlace: null }] }
    : { estado: 'revisar', texto: `El agente no encontró la cláusula ${medida} en lo que leyó. Revísala en el contrato.`, fuentes: [DEL_CONTRATO] }
}

function delAviso(veces: number, siFalta: 'brecha' | 'revisar'): Punto {
  return veces > 0
    ? { estado: 'cumple', texto: `Se le avisó antes por escrito ${veces === 1 ? '1 vez' : `${veces} veces`}.`, fuentes: [DE_LAS_MEDIDAS] }
    : { estado: siFalta, texto: 'No consta un aviso previo por escrito, y el contrato lo pide.', fuentes: [DE_LAS_MEDIDAS] }
}

function analizar({ fundamento, mes }: MontoARevisar): AnalisisDeRetencion {
  const { propuesto, declarado } = leerCalculo(fundamento)
  return analizarRetencion(
    { ...mes, monto: declarado || propuesto, montoEnUnPapel: declarado > 0, aprobada: false },
    { porPagar: null, infraccionDeLaDT: false },
  )
}

/** `fuentesDe`: las fuentes de un criterio del análisis legal, que viven en contenido/legal/. */
export function revisarMonto(
  entrada: MontoARevisar,
  fuentesDe: (criterio: AnalisisDeRetencion['criterios'][number]['clave']) => Punto['fuentes'] = () => [],
): RevisionDelMonto {
  const { tipo, clausula, avisosPrevios } = entrada
  if (tipo === 'retencion') {
    const analisis = analizar(entrada)
    const { propuesto } = leerCalculo(entrada.fundamento)
    const tope = analisis.decision === 'retener' ? analisis.monto : null
    return {
      estado: tope === null ? 'sin_respaldo' : propuesto !== null && propuesto > tope ? 'con_brechas' : 'respaldado',
      titulo: analisis.titulo,
      que:
        tope !== null && propuesto !== null && propuesto > tope
          ? `El resto hasta ${pesos(propuesto)} es una estimación: no está en un papel.`
          : analisis.que,
      tope,
      limite: analisis.criterios.some((c) => c.estado === 'no_cumple') ? null : Math.max(tope ?? 0, propuesto ?? 0) || null,
      puntos: [
        ...analisis.criterios.map(({ clave, nombre, estado, dato, analisis: detalle }): Punto => {
          // Sin un monto escrito en un papel no hay qué retener: no queda a criterio de quien mira.
          const falta = estado === 'no_cumple' || (clave === 'monto' && estado === 'por_revisar')
          return {
            estado: falta ? 'brecha' : estado === 'cumple' ? 'cumple' : 'revisar',
            // Entre lo que falta va solo el dato: el nombre del criterio está escrito como ya cumplido.
            texto: falta ? dato : `${nombre}. ${dato.replace(' Escríbelo aquí.', '')}`,
            detalle: clave === 'monto' && falta ? 'Sirve para dimensionar, no para descontar: puede ser más de lo que se debe. Pide la planilla de cotizaciones o las liquidaciones.' : detalle,
            fuentes: fuentesDe(clave),
          }
        }),
        delContrato(clausula, 'de retención'),
        // El contrato pide avisar antes; la ley no lo exige para esta retención, así que no la frena.
        delAviso(avisosPrevios, 'revisar'),
      ],
    }
  }
  const contrato = delContrato(clausula, 'de multas y amonestaciones')
  if (tipo === 'amonestacion') {
    const aviso = delAviso(avisosPrevios, 'brecha')
    return {
      estado: aviso.estado === 'cumple' ? 'respaldado' : 'con_brechas',
      titulo: aviso.estado === 'cumple' ? 'Se puede amonestar' : 'Falta un aviso previo',
      que: 'No lleva monto: queda como antecedente del contratista.',
      tope: null,
      limite: null,
      puntos: [contrato, aviso],
    }
  }
  // Una multa vale lo que se pactó: sin los días y sin la UF de esos días no hay monto que sostener.
  return {
    estado: 'sin_respaldo',
    titulo: 'Esta multa todavía no se puede aplicar',
    que: 'El contrato fija las multas en UF por día. Falta con qué calcularla.',
    tope: null,
    limite: null,
    puntos: [
      { estado: 'brecha', texto: 'No consta qué días y qué personas se multan, ni el valor de la UF de esos días.', fuentes: [DE_LAS_MEDIDAS] },
      delAviso(avisosPrevios, 'brecha'),
      contrato,
      {
        estado: 'revisar',
        texto: 'La ley no fija el monto de una multa entre empresas: vale lo que pactaron en el contrato, y un juez puede rebajarla si es excesiva.',
        fuentes: [{ nombre: 'Código Civil, arts. 1535, 1544 y 1545', enlace: null }],
      },
    ],
  }
}

/** Si ese monto se puede aprobar. Una amonestación no lleva monto y no se frena por esto. */
export function sePuedeAplicar({ limite }: RevisionDelMonto, monto: number | null): boolean {
  return limite !== null && monto !== null && monto > 0 && monto <= limite
}
