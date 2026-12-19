import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cargarCasos } from './casos'

const casos = cargarCasos([])
const nombresDe = (numero: string) =>
  casos.find((c) => c.id.startsWith(numero))!.documentos.map((d) => d.tipo)

test('lee los 10 casos con su contrato', () => {
  assert.equal(casos.length, 10)
  assert.ok(casos.every((c) => c.documentos.some((d) => d.tipo === 'contrato_trabajo')))
})

test('un papel que falta no se sube, y el anexo se reconoce', () => {
  assert.equal(nombresDe('07').filter((t) => t === 'papel_legajo').length, 2)
  assert.equal(nombresDe('02').at(-1), 'anexo')
})

test('al agente no le llega la respuesta', () => {
  for (const { documentos, motivo } of casos) {
    for (const { texto } of documentos) {
      assert.ok(!texto.includes(motivo) && !/esperado|qué error tiene/i.test(texto))
    }
  }
})
