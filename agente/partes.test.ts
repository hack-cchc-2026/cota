import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PDFDocument } from 'pdf-lib'
import { cortar, partesValidas } from './partes'

test('las partes de un PDF tienen que ir en orden y cubrirlo entero', () => {
  const parte = (desde: number, hasta: number) => ({ titulo: 'x', desde, hasta })
  assert.equal(partesValidas(4, [parte(1, 2), parte(3, 3), parte(4, 4)]), true)
  assert.equal(partesValidas(4, [parte(1, 4)]), false, 'un solo documento no se separa')
  assert.equal(partesValidas(4, [parte(1, 2), parte(4, 4)]), false, 'falta la página 3')
  assert.equal(partesValidas(4, [parte(1, 2), parte(2, 4)]), false, 'la página 2 va dos veces')
  assert.equal(partesValidas(4, [parte(1, 2), parte(3, 5)]), false, 'la página 5 no existe')
  assert.equal(partesValidas(4, [parte(1, 2), parte(3, 3)]), false, 'falta la última')
})

test('cortar deja solo las páginas pedidas', async () => {
  const original = await PDFDocument.create()
  for (const ancho of [100, 200, 300, 400]) original.addPage([ancho, 500])
  const parte = await PDFDocument.load(await cortar(original, { desde: 2, hasta: 3 }))
  assert.deepEqual(parte.getPages().map((pagina) => pagina.getWidth()), [200, 300])
})
