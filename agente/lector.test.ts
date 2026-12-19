import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leerDeTrabajador } from './lector'

test('un formato que no se puede leer se rechaza antes de llamar al modelo', async () => {
  await assert.rejects(
    leerDeTrabajador({ contenido: Buffer.from(''), mime: 'image/heic' }),
    /Sube un PDF o una foto/,
  )
})
