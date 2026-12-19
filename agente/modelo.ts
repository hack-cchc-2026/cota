import { AsyncLocalStorage } from 'node:async_hooks'
import Anthropic from '@anthropic-ai/sdk'

// Se leen al usarlos, y no al importar el módulo, para que .env ya esté cargado.
/** El que decide: el bucle del agente, el juicio y la redacción. */
export const modeloDelAgente = () => process.env['MODELO_AGENTE'] || 'claude-sonnet-5-5'
/** El que solo extrae: los lectores de documentos y de fotos. */
export const modeloLector = () => process.env['MODELO_LECTOR'] || 'claude-haiku-5-5'

let cliente: Anthropic | undefined

export function clienteDelModelo(): Anthropic {
  // El examen corre sin gastar: lo que necesita el modelo falla con este mensaje.
  if (process.env['MODELO_DE_MENTIRA'] === '1') {
    throw new Error('Modelo de mentira: esta prueba necesita el modelo. Córrela con --modelo-real, de a una.')
  }
  cliente ??= new Anthropic()
  return cliente
}

/**
 * El SDK reintenta si no logra conectarse, pero no si la conexión se corta a mitad de la respuesta.
 * Repetir la llamada es seguro: hasta que la respuesta no llega completa no se ha hecho nada.
 */
export async function conReintento<T>(llamar: () => Promise<T>, intentos = 3): Promise<T> {
  for (let intento = 1; ; intento++) {
    try {
      return await llamar()
    } catch (error) {
      if (!(error instanceof Anthropic.APIConnectionError) || intento === intentos) throw error
      await new Promise((seguir) => setTimeout(seguir, intento * 2000))
    }
  }
}

export type Consumo = {
  modelo: string
  llamadas: number
  entrada: number
  salida: number
  cacheEscrito: number
  cacheLeido: number
}

const enCurso = new AsyncLocalStorage<Map<string, Consumo>>()

/** Cuenta los tokens de todas las llamadas al modelo que se hagan dentro de `hacer`, aunque falle. */
export function medirConsumo<T>(hacer: () => Promise<T>) {
  const cuenta = new Map<string, Consumo>()
  return { resultado: enCurso.run(cuenta, hacer), consumo: () => [...cuenta.values()] }
}

/** Se llama con cada respuesta del modelo; la devuelve tal cual. */
export function contar<R extends { model: string; usage: Anthropic.Usage }>(respuesta: R): R {
  const cuenta = enCurso.getStore()
  if (cuenta) {
    const { model, usage } = respuesta
    const total = cuenta.get(model) ?? { modelo: model, llamadas: 0, entrada: 0, salida: 0, cacheEscrito: 0, cacheLeido: 0 }
    total.llamadas += 1
    total.entrada += usage.input_tokens
    total.salida += usage.output_tokens
    total.cacheEscrito += usage.cache_creation_input_tokens ?? 0
    total.cacheLeido += usage.cache_read_input_tokens ?? 0
    cuenta.set(model, total)
  }
  return respuesta
}

// Sin saldo, la API responde con el mismo código que un archivo malo; sin clave, ni siquiera sale.
const ES_DE_LA_CUENTA = /credit balance|authentication|api ?key|modelo de mentira/i

/** Si falla la API, falla el evento y se reintenta. Un archivo malo hay que pedirlo de nuevo. */
export function esDelArchivo(error: unknown): boolean {
  if (error instanceof Error && ES_DE_LA_CUENTA.test(error.message)) return false
  return !(error instanceof Anthropic.APIError) || error instanceof Anthropic.BadRequestError
}

/** El modelo no respondió o no se pudo usar: sin saldo, sin conexión, de mentira o cortado a medias. */
export function faltoElModelo(error: unknown): boolean {
  if (error instanceof Anthropic.APIError) return true
  return error instanceof Error && /modelo de mentira|el modelo se detuvo/i.test(error.message)
}
