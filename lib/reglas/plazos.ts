import { fechaEnChile } from './fechas'
import { limiteDelMes } from './mes'

// Los plazos de agente/instrucciones/11-contratista-no-responde.md.

export type PasoDePlazo = 'recordar' | 'escalar'

/** Horas desde el primer aviso hasta cada paso. Sin el paso, no corresponde darlo. */
type Plazo = Partial<Record<PasoDePlazo, number>>

/** Mientras falte un papel del ingreso, el trabajador no entra: hay gente parada. */
const INGRESO: Plazo = { escalar: 2 }
const CORRECCION: Plazo = { recordar: 24, escalar: 48 }
// Los papeles que no llegan tienen plazo hasta el día 10: ese vencimiento lo escala el cierre.
const PAPEL_DEL_MES: Plazo = { recordar: 24 }

const PLAZO_POR_REGLA: Record<string, Plazo> = {
  solo_en_ficha: CORRECCION,
  solo_en_asistencia: CORRECCION,
  otra_faena: CORRECCION,
  sin_cotizar: CORRECCION,
  dias_sin_cotizar: CORRECCION,
  dias_sin_pagar: CORRECCION,
  falta_en_f30_1: CORRECCION,
  cotizado_sin_asistencia: CORRECCION,
  fila_no_se_lee: CORRECCION,
  falta_f30_1: PAPEL_DEL_MES,
  falta_planilla: PAPEL_DEL_MES,
  papel_no_corresponde: PAPEL_DEL_MES,
  declara_deuda: PAPEL_DEL_MES,
}

/** Lo que hay que esperar por un hallazgo. Vacío si no se le pidió nada al contratista. */
export function plazoDe({ cruce, regla }: { cruce: string; regla: string }): Plazo {
  return cruce === 'papel_papel' ? INGRESO : (PLAZO_POR_REGLA[regla] ?? {})
}

const HORA = 3_600_000
const despues = (momento: Date, horas: number) => new Date(momento.getTime() + horas * HORA)

/** Cuándo toca un paso, o null si no corresponde. */
export function cuandoToca(
  paso: PasoDePlazo,
  hallazgo: { cruce: string; regla: string },
  pedidoEn: Date,
  /** El mes que se cierra, si el pedido es del cierre. */
  periodo: string | null,
): Date | null {
  const horas = plazoDe(hallazgo)[paso]
  if (horas === undefined) return null
  const momento = despues(pedidoEn, horas)
  if (periodo) {
    // Si entremedio vence el día 10, ese evento ya escala y propone la retención.
    const limite = limiteDelMes(periodo)
    if (fechaEnChile(pedidoEn) <= limite && fechaEnChile(momento) >= limite) return null
  }
  return momento
}

/**
 * El paso que toca dar ahora por un pedido sin respuesta. Si el reloj estuvo detenido y se juntaron
 * los dos, va solo el último: recordar después de escalar ya no sirve.
 */
export function pasoQueToca(
  hallazgos: { cruce: string; regla: string }[],
  pedidoEn: Date,
  periodo: string | null,
  ahora: Date,
): PasoDePlazo | null {
  const toca = (paso: PasoDePlazo) =>
    hallazgos.some((h) => {
      const momento = cuandoToca(paso, h, pedidoEn, periodo)
      return momento !== null && momento <= ahora
    })
  return toca('escalar') ? 'escalar' : toca('recordar') ? 'recordar' : null
}
