import Anthropic from '@anthropic-ai/sdk'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conReintento } from './modelo'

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
