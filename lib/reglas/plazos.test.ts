import assert from 'node:assert/strict'
import { test } from 'node:test'
import { horaEnChile, pasoQueToca } from './index'

const INGRESO = { cruce: 'papel_papel', regla: 'lugar_es_la_obra' }
const FAENA = { cruce: 'papel_practica', regla: 'otra_faena' }
const COTIZACION = { cruce: 'practica_pago', regla: 'sin_cotizar' }
const F30 = { cruce: 'practica_pago', regla: 'falta_f30_1' }

// Lunes 14 de diciembre de 2026, 7:21 en Chile.
const PEDIDO = new Date('2026-12-14T10:21:00Z')
const tras = (horas: number, desde = PEDIDO) => new Date(desde.getTime() + horas * 3_600_000)

test('un papel del ingreso se escala a las 2 horas, sin recordatorio', () => {
  assert.equal(pasoQueToca([INGRESO], PEDIDO, null, tras(1.9)), null)
  assert.equal(pasoQueToca([INGRESO], PEDIDO, null, tras(2)), 'escalar')
})

test('una corrección se recuerda a las 24 horas y se escala a las 48', () => {
  assert.equal(pasoQueToca([FAENA], PEDIDO, null, tras(23)), null)
  assert.equal(pasoQueToca([FAENA], PEDIDO, null, tras(24)), 'recordar')
  assert.equal(pasoQueToca([FAENA], PEDIDO, null, tras(48)), 'escalar')
})

test('lo que no se le pidió al contratista no tiene plazo', () => {
  for (const regla of ['no_habilitado', 'fuera_de_horario', 'no_se_lee']) {
    assert.equal(pasoQueToca([{ cruce: 'papel_practica', regla }], PEDIDO, null, tras(90)), null)
  }
})

test('las cotizaciones siguen su plazo si el día 10 no cae en el medio', () => {
  const el4 = new Date('2026-12-04T15:00:00Z')
  assert.equal(pasoQueToca([COTIZACION], el4, '2026-11', tras(24, el4)), 'recordar')
  assert.equal(pasoQueToca([COTIZACION], el4, '2026-11', tras(48, el4)), 'escalar')
  const el9 = new Date('2026-12-09T15:00:00Z')
  assert.equal(pasoQueToca([COTIZACION], el9, '2026-11', tras(72, el9)), null)
  const el14 = new Date('2026-12-14T15:00:00Z')
  assert.equal(pasoQueToca([COTIZACION], el14, '2026-11', tras(48, el14)), 'escalar')
})

test('el papel del mes que falta, o que declara una deuda, se recuerda, y lo escala el cierre', () => {
  const el4 = new Date('2026-12-04T15:00:00Z')
  const DEUDA = { cruce: 'practica_pago', regla: 'declara_deuda' }
  for (const papel of [F30, DEUDA]) {
    assert.equal(pasoQueToca([papel], el4, '2026-11', tras(72, el4)), 'recordar')
  }
})

test('hora de Chile sin cero inicial, con horario de verano e invierno', () => {
  assert.equal(horaEnChile(PEDIDO), '7:21')
  assert.equal(horaEnChile(new Date('2026-07-01T20:05:00Z')), '16:05')
  assert.equal(horaEnChile(new Date('2026-12-14T03:00:00Z')), '0:00')
})
