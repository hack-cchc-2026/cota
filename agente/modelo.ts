import Anthropic from '@anthropic-ai/sdk'

export const MODELO = 'claude-opus-5-5'

let cliente: Anthropic | undefined

// Se crea al usarlo, y no al importar el módulo, para que .env ya esté cargado.
export function clienteDelModelo(): Anthropic {
  cliente ??= new Anthropic()
  return cliente
}
