import Anthropic from '@anthropic-ai/sdk'

export const MODELO = 'claude-opus-5-5'

let cliente: Anthropic | undefined

// Se crea al usarlo, y no al importar el módulo, para que .env ya esté cargado.
export function clienteDelModelo(): Anthropic {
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
