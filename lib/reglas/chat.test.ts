import assert from 'node:assert/strict'
import { test } from 'node:test'
import { despiertaAlAgente } from './chat'

test('un saludo o una coordinación no despierta al agente', () => {
  assert.equal(despiertaAlAgente('Buenos días, mañana llega la pintura al piso 3'), null)
  assert.equal(despiertaAlAgente('Gracias, quedó bien'), null)
  assert.equal(despiertaAlAgente('Necesitamos más rodillos'), null)
})

test('lo despierta quien le habla, un pedido con plazo o un dato de salud', () => {
  assert.equal(despiertaAlAgente('Agente, ¿qué le falta a Rosa?'), 'le_hablan')
  assert.equal(despiertaAlAgente('Necesito el F30-1 de noviembre antes del viernes'), 'pedido_con_plazo')
  assert.equal(despiertaAlAgente('Por favor suban el contrato de Jorge hoy a las 18:00'), 'pedido_con_plazo')
  assert.equal(despiertaAlAgente('Jorge no viene, tiene una hernia y está con licencia médica'), 'dato_de_salud')
})
