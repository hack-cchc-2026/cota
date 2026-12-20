import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Retencion } from './mes'
import { explicarCalculo, leerCalculo, revisarMonto, sePuedeAplicar, type MontoARevisar } from './respaldo-del-monto'

const DETALLE: Retencion['detalle'] = [
  { nombre: 'Carlos Fuentes', dias: 6, valorDiario: 7000, estimado: false },
  { nombre: 'Hernán Poblete', dias: 11, valorDiario: 7000, estimado: true },
]
const escrito = (r: Retencion) => `Faltan días.\n\nCálculo:\n${explicarCalculo(r)}`
const revisar = (cambios: Partial<MontoARevisar> = {}) =>
  revisarMonto({
    tipo: 'retencion',
    fundamento: escrito({ monto: 119_000, detalle: DETALLE, deudas: [] }),
    hoy: '2026-12-19',
    periodo: '2026-11',
    abiertas: [{ regla: 'falta_en_f30_1', descripcion: 'Hernán no aparece en el F30-1.' }],
    clausula: { texto: 'retener del estado de pago', pagina: 3 },
    certificadoConNombres: true,
    avisosPrevios: 0,
    ...cambios,
  })

test('el cálculo escrito se vuelve a leer igual', () => {
  const { lineas, propuesto } = leerCalculo(escrito({ monto: 1_250_000, detalle: DETALLE, deudas: [{ monto: 1_250_000, texto: '' }, { monto: null, texto: '' }] }))
  assert.equal(propuesto, 1_250_000)
  assert.deepEqual(lineas.map((l) => [l.concepto, l.dias, l.monto, l.respaldada]), [
    ['Carlos Fuentes', 6, 42_000, true],
    ['Hernán Poblete', 11, 77_000, false],
    ['Deuda que declara el F30-1', null, 1_250_000, true],
    ['Deuda que declara el F30-1', null, null, false],
  ])
  assert.deepEqual(leerCalculo('Sin cálculo.'), { lineas: [], propuesto: null })
})

test('una estimación no cuenta para el tope y queda como brecha', () => {
  const r = revisar()
  assert.equal(r.estado, 'con_brechas')
  assert.equal(r.tope, 42_000)
  assert.ok(r.puntos.some((p) => p.estado === 'brecha' && p.texto.startsWith('Hernán')))
  assert.equal(sePuedeAplicar(r, 42_000), true)
  assert.equal(sePuedeAplicar(r, 42_001), false)
  assert.equal(sePuedeAplicar(r, 0), false)
})

test('si todo consta en papeles, el monto completo queda respaldado', () => {
  const r = revisar({ fundamento: escrito({ monto: 42_000, detalle: [DETALLE[0]!], deudas: [] }) })
  assert.deepEqual([r.estado, r.tope], ['respaldado', 42_000])
})

test('la deuda del certificado y los días no se suman', () => {
  const fundamento = escrito({ monto: 50_000, detalle: [DETALLE[0]!], deudas: [{ monto: 50_000, texto: '' }] })
  assert.equal(revisar({ fundamento, abiertas: [{ regla: 'declara_deuda', descripcion: '' }] }).tope, 50_000)
})

test('un valor diario que parece sueldo no se da por cotización', () => {
  const fundamento = escrito({ monto: 210_000, detalle: [{ ...DETALLE[0]!, valorDiario: 35_000 }], deudas: [] })
  const r = revisar({ fundamento })
  assert.equal(r.tope, null)
  assert.equal(sePuedeAplicar(r, 210_000), false)
})

test('sin un incumplimiento no hay respaldo', () => {
  for (const cambios of [
    { abiertas: [] },
    { periodo: null },
    // El certificado sirve y nombra a todos: que la planilla no calce no da título.
    { abiertas: [{ regla: 'dias_sin_cotizar', descripcion: '' }] },
    // Todavía no vence el plazo para acreditar.
    { hoy: '2026-12-05', abiertas: [{ regla: 'falta_f30_1', descripcion: '' }] },
  ]) {
    const r = revisar(cambios)
    assert.equal(r.estado, 'sin_respaldo')
    assert.equal(sePuedeAplicar(r, 1), false)
    assert.equal(sePuedeAplicar(r, null), false)
  }
})

test('un F30-1 sin deuda y sin nombres no acredita los días que faltan en la planilla', () => {
  const r = revisar({ certificadoConNombres: false, abiertas: [{ regla: 'sin_cotizar', descripcion: '' }, { regla: 'dias_sin_cotizar', descripcion: '' }] })
  assert.deepEqual([r.estado, r.tope], ['con_brechas', 42_000])
})

test('sin papeles con monto hay motivo, pero no cifra', () => {
  const r = revisar({ fundamento: escrito({ monto: null, detalle: [], deudas: [] }), abiertas: [{ regla: 'falta_f30_1', descripcion: '' }] })
  assert.deepEqual([r.estado, r.tope], ['con_brechas', null])
  assert.equal(sePuedeAplicar(r, null), true)
  assert.equal(sePuedeAplicar(r, 100_000), false)
})

test('una multa sin días ni UF no se puede aplicar', () => {
  const r = revisar({ tipo: 'multa', fundamento: 'Entró sin ingreso aprobado.', avisosPrevios: 2 })
  assert.equal(r.estado, 'sin_respaldo')
  assert.equal(sePuedeAplicar(r, 90_000), false)
})

test('una amonestación necesita el aviso previo que pide el contrato', () => {
  assert.equal(revisar({ tipo: 'amonestacion', avisosPrevios: 3 }).estado, 'respaldado')
  assert.equal(revisar({ tipo: 'amonestacion', avisosPrevios: 0 }).estado, 'con_brechas')
})
