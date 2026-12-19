import type { CampoDeMarco, FichaContratoMarco, ReglasDelMarco } from '../tipos'
import { esFecha } from './fechas'
import { formatearRut } from './rut'
import { contieneFrase, normalizar } from './texto'

// Lo que se comprueba del contrato marco, de agente/instrucciones/01-contrato-base.md.

type Leido<F> = { documentoId: string; ficha: F }

const PARTES = ['mandante', 'contratista'] as const
const firmo = (ficha: Pick<FichaContratoMarco, 'firmas'>, parte: (typeof PARTES)[number]) =>
  ficha.firmas.some((f) => f.quien === parte && f.presente)
const firmadoPorTodos = (ficha: FichaContratoMarco) => PARTES.every((parte) => firmo(ficha, parte))

/** Pueden estar en varias cláusulas: un anexo les agrega una y no borra las demás. */
const EN_VARIAS_CLAUSULAS: readonly CampoDeMarco[] = [
  'condiciones_pago',
  'alcance_faena',
  'incluye_precio',
  'documentos_estado_pago',
  'retenciones',
  'multas',
  'termino_anticipado',
]

/**
 * Las reglas que rigen: el último contrato marco, con lo que cambió cada anexo firmado que llegó
 * después. Cada dato que viene de un anexo lleva su documento. null si todavía no hay contrato.
 */
export function reunirMarco(
  /** Del más antiguo al más nuevo. */
  leidos: Leido<FichaContratoMarco>[],
): Leido<ReglasDelMarco> | null {
  const base = leidos.findLastIndex(({ ficha }) => ficha.tipo === 'contrato_marco')
  if (base < 0) return null
  const { documentoId, ficha } = leidos[base]!
  const anexos = leidos
    .slice(base + 1)
    .filter((l) => l.ficha.tipo === 'anexo' && firmadoPorTodos(l.ficha))
  return {
    documentoId,
    ficha: anexos.reduce<ReglasDelMarco>((reglas, anexo) => {
      const deAnexo = <T extends object>(dato: T) => ({ ...dato, documentoId: anexo.documentoId })
      const cambia = new Set<CampoDeMarco>(anexo.ficha.datos.map((d) => d.campo))
      return {
        ...reglas,
        datos: [
          // Lo más nuevo va primero.
          ...anexo.ficha.datos.map(deAnexo),
          ...reglas.datos.filter(
            (d) => !cambia.has(d.campo) || EN_VARIAS_CLAUSULAS.includes(d.campo),
          ),
        ],
        condiciones: [...reglas.condiciones, ...anexo.ficha.condiciones.map(deAnexo)],
        ilegibles: reglas.ilegibles.filter((campo) => !cambia.has(campo)),
      }
    }, ficha),
  }
}

const NOMBRES: Partial<Record<CampoDeMarco, string>> = {
  obra: 'el nombre de la obra',
  direccion_obra: 'la dirección de la obra',
  faena: 'la faena contratada',
  alcance_faena: 'el alcance de la faena',
  fecha_inicio: 'la fecha de inicio',
  fecha_termino: 'la fecha de término',
  horario_obra: 'el horario de la obra',
  condiciones_pago: 'las condiciones de pago',
  documentos_estado_pago: 'los documentos que se exigen para cada estado de pago',
  retenciones: 'las retenciones',
  multas: 'las multas',
}
const NECESARIOS = Object.keys(NOMBRES).filter(
  (campo) => campo !== 'direccion_obra' && campo !== 'alcance_faena',
) as CampoDeMarco[]

export type ProblemaDelMarco = {
  /** `ajeno`: no es el contrato de esta obra con este contratista. */
  clase: 'falta' | 'firma' | 'dato' | 'ajeno'
  texto: string
}

/** Lo que hay que completar o aclarar antes de que las partes confirmen las reglas. */
export function revisarMarco(
  ficha: FichaContratoMarco | ReglasDelMarco,
  registro: { obra: string; mandanteRut: string; contratistaRut: string },
): ProblemaDelMarco[] {
  const problemas: ProblemaDelMarco[] = []
  const anotar = (clase: ProblemaDelMarco['clase'], texto: string) => problemas.push({ clase, texto })
  const valor = (campo: CampoDeMarco) => ficha.datos.find((d) => d.campo === campo)?.valor

  const obra = valor('obra')
  if (obra && !contieneFrase(obra, registro.obra) && !contieneFrase(registro.obra, obra)) {
    anotar('ajeno', `El contrato es para la obra «${obra}» y se cargó en ${registro.obra}.`)
  }
  for (const parte of PARTES) {
    const rut = valor(`${parte}_rut`)
    const de = parte === 'mandante' ? 'de la constructora' : 'del contratista'
    if (!rut) {
      anotar('falta', `No aparece el RUT ${de}.`)
      continue
    }
    const leido = formatearRut(rut)
    const registrado = formatearRut(registro[`${parte}Rut`])
    if (!leido) anotar('dato', `El RUT ${de}, ${rut}, no es válido.`)
    else if (registrado && leido !== registrado) {
      anotar('ajeno', `El contrato trae el RUT ${de} ${leido} y el registrado es ${registrado}.`)
    }
  }
  for (const campo of NECESARIOS) {
    if (ficha.ilegibles.includes(campo)) anotar('falta', `No se alcanza a leer ${NOMBRES[campo]}.`)
    else if (!valor(campo)) anotar('falta', `No ${/^l[oa]s/.test(NOMBRES[campo]!) ? 'aparecen' : 'aparece'} ${NOMBRES[campo]}.`)
  }
  const [inicio, termino] = [valor('fecha_inicio'), valor('fecha_termino')]
  if (inicio && termino && esFecha(inicio) && esFecha(termino) && termino <= inicio) {
    anotar('dato', 'La fecha de término no es posterior a la de inicio.')
  }
  for (const parte of PARTES) {
    if (!firmo(ficha, parte)) {
      anotar('firma', `Falta la firma ${parte === 'mandante' ? 'de la constructora' : 'del contratista'}.`)
    }
  }
  return problemas
}

// Contra esto se mide a cada trabajador. Lo demás es para los estados de pago.
const PARA_TRABAJADORES = [
  'obra',
  'direccion_obra',
  'faena',
  'alcance_faena',
  'fecha_inicio',
  'fecha_termino',
  'horario_obra',
] as const satisfies CampoDeMarco[]

export type CambioDelMarco = {
  campo: (typeof PARA_TRABAJADORES)[number]
  nombre: string
  antes: string | null
  ahora: string | null
}

/** Lo que cambió de las reglas con que se mide a los trabajadores. */
export function cambiosDelMarco(antes: ReglasDelMarco, ahora: ReglasDelMarco): CambioDelMarco[] {
  const valor = ({ datos }: ReglasDelMarco, campo: CampoDeMarco) =>
    datos
      .filter((d) => d.campo === campo)
      .map((d) => d.valor)
      .join(' ') || null
  return PARA_TRABAJADORES.flatMap((campo) => {
    const cambio = { campo, nombre: NOMBRES[campo]!, antes: valor(antes, campo), ahora: valor(ahora, campo) }
    return normalizar(cambio.antes ?? '') === normalizar(cambio.ahora ?? '') ? [] : [cambio]
  })
}
