import Anthropic from '@anthropic-ai/sdk'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conReintento, esDelArchivo } from './modelo'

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
