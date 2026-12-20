import { nombreDelMes, pesos } from './mes'

/** El estado de pago de un mes, estimado con el precio y el plazo del contrato marco. */
export type EstadoDePagoEstimado = {
  /** Pesos del mes, sin IVA si el precio no lo incluye. */
  monto: number
  /** El precio total del contrato marco. */
  precio: number
  /** Meses del plazo, contando el de inicio y el de término. */
  meses: number
  /** De dónde sale el precio: la página y el texto literal que leyó el lector. */
  pagina: number
  cita: string
  /** Una línea para mostrar bajo la cifra. Siempre dice que es una estimación. */
  explicacion: string
}

type Dato = { campo: string; valor: string; pagina: number; texto: string }

function datosDe(reglas: unknown): Dato[] {
  const datos = (reglas as { datos?: unknown } | null)?.datos
  if (!Array.isArray(datos)) return []
  return datos.filter(
    (d): d is Dato =>
      typeof d?.campo === 'string' && typeof d.valor === 'string' && typeof d.pagina === 'number' && typeof d.texto === 'string',
  )
}

/** «$186.500.000 más IVA», «186500000» o «186.500.000» → 186500000. Null si no hay una cifra en pesos. */
export function leerPesos(texto: string): number | null {
  const cifra = /(\d{1,3}(?:\.\d{3})+|\d{4,})/.exec(texto)?.[1]
  return cifra ? Number(cifra.replaceAll('.', '')) : null
}

const mesDe = (fecha: string) => (/^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha.slice(0, 7) : null)
const contarMeses = (desde: string, hasta: string) => {
  const [a, m] = desde.split('-').map(Number) as [number, number]
  const [b, n] = hasta.split('-').map(Number) as [number, number]
  return (b - a) * 12 + (n - m) + 1
}

/**
 * Cuánto se le pagaría al contratista en el estado de pago de `periodo` (AAAA-MM), repartiendo el
 * precio del contrato marco en partes iguales entre los meses del plazo. Es una estimación: el pago
 * real depende del avance que se reciba conforme. Null si el lector no trajo el precio o el plazo,
 * o si el mes queda fuera del plazo; en ese caso no se muestra cifra.
 */
export function estadoDePagoEstimado(reglas: unknown, periodo: string): EstadoDePagoEstimado | null {
  const datos = datosDe(reglas)
  const dato = (campo: string) => datos.find((d) => d.campo === campo)
  const delPrecio = dato('monto')
  const precio = delPrecio && leerPesos(delPrecio.valor)
  const desde = mesDe(dato('fecha_inicio')?.valor ?? '')
  const hasta = mesDe(dato('fecha_termino')?.valor ?? '')
  if (!delPrecio || !precio || !desde || !hasta || hasta < desde) return null
  if (periodo < desde || periodo > hasta) return null
  const meses = contarMeses(desde, hasta)
  const monto = Math.round(precio / meses)
  return {
    monto,
    precio,
    meses,
    pagina: delPrecio.pagina,
    cita: delPrecio.texto,
    explicacion:
      `Estimación: el precio del contrato marco, ${pesos(precio)} (página ${delPrecio.pagina}), ` +
      `dividido en los ${meses} meses del plazo, de ${nombreDelMes(desde)} a ${nombreDelMes(hasta)}. ` +
      'El estado de pago real depende del avance que se reciba conforme.',
  }
}
