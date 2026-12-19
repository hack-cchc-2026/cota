import Anthropic from '@anthropic-ai/sdk'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conReintento, contar, esDelArchivo, medirConsumo } from './modelo'

test('repite si se corta la conexión, y no por otros errores', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let veces = 0
  const resultado = conReintento(async () => {
    if (++veces === 1) throw new Anthropic.APIConnectionError({ message: 'corte' })
    return 'listo'
  })
  await new Promise(setImmediate)
  t.mock.timers.tick(2000)
  assert.equal(await resultado, 'listo')

  let otras = 0
  await assert.rejects(
    conReintento(async () => {
      otras++
      throw new Error('otro error')
    }),
  )
  assert.equal(otras, 1)
})

const rechazo = (status: number, message: string) =>
  Anthropic.APIError.generate(
    status,
    { type: 'error', error: { type: 'invalid_request_error', message } },
    undefined,
    new Headers(),
  )

test('un archivo que la API no puede abrir se pide de nuevo', () => {
  assert.ok(esDelArchivo(rechazo(400, 'The PDF specified was not valid.')))
  assert.ok(esDelArchivo(new Error('No se puede leer un archivo image/heic.')))
})

test('la falta de saldo, de clave o de servicio no es culpa del archivo', async () => {
  assert.ok(!esDelArchivo(rechazo(400, 'Your credit balance is too low to access the Anthropic API.')))
  assert.ok(!esDelArchivo(rechazo(429, 'rate limited')))
  assert.ok(!esDelArchivo(rechazo(500, 'internal error')))
  const sinClave = new Anthropic({ apiKey: null, authToken: null })
  const error = await sinClave.messages
    .create({ model: 'x', max_tokens: 1, messages: [] })
    .catch((e: unknown) => e)
  assert.ok(!esDelArchivo(error))
})

test('el consumo se cuenta por evento y por modelo, y no se mezcla con otro que corre a la vez', async () => {
  const respuesta = (model: string, entrada: number) =>
    ({ model, usage: { input_tokens: entrada, output_tokens: 10, cache_creation_input_tokens: null, cache_read_input_tokens: 5 } }) as unknown as Parameters<typeof contar>[0]
  const uno = medirConsumo(async () => {
    contar(respuesta('sonnet', 100))
    await new Promise((listo) => setTimeout(listo, 5))
    contar(respuesta('sonnet', 50))
    contar(respuesta('haiku', 7))
  })
  const otro = medirConsumo(async () => {
    contar(respuesta('sonnet', 1))
  })
  await Promise.all([uno.resultado, otro.resultado])
  assert.deepEqual(uno.consumo(), [
    { modelo: 'sonnet', llamadas: 2, entrada: 150, salida: 20, cacheEscrito: 0, cacheLeido: 10 },
    { modelo: 'haiku', llamadas: 1, entrada: 7, salida: 10, cacheEscrito: 0, cacheLeido: 5 },
  ])
  assert.equal(otro.consumo()[0]?.entrada, 1)
})
