import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pesos, type ReglaDelMes } from './mes'
import { leerCalculo, revisarMonto, sePuedeAplicar, type MontoARevisar } from './respaldo-del-monto'

// Las mismas líneas que escribe explicarCalculo, en agente/mes.ts.
const calculo = (total: number | null, ...lineas: string[]) =>
  [
    'Faltan días.\n\nCálculo:\nHernán Poblete: 11 días trabajados sin cotizar.',
    ...lineas,
    total === null
      ? 'Sin monto: los papeles no traen todos los valores con qué calcularlo.'
      : `Total: ${pesos(total)}. Es una referencia para decidir, no lo que se le debe a cada trabajador.`,
  ].join('\n')
const ESTIMADO = calculo(80_000, 'Estimación de los días sin cotizar: $80.000. Es la misma cuenta del monto en riesgo de la obra.')
const deuda = (monto: number | null, total = monto) =>
  calculo(total, monto === null ? 'Deuda o reclamo que declara el F30-1, sin monto escrito' : `Deuda o reclamo que declara el F30-1: ${pesos(monto)}`)
const revisar = (fundamento: string, reglas: ReglaDelMes[], cambios: Partial<MontoARevisar> = {}, hoy = '2026-12-19') =>
  revisarMonto({
    tipo: 'retencion',
    fundamento,
    mes: { hoy, periodo: '2026-11', hallazgos: reglas.map((regla) => ({ regla, descripcion: regla })), contratoPideElCertificado: true },
    clausula: { texto: 'retener del estado de pago', pagina: 3 },
    avisosPrevios: 0,
    ...cambios,
  })
const brechas = (r: ReturnType<typeof revisar>) => r.puntos.filter((p) => p.estado === 'brecha').length

test('lee del cálculo escrito el total y lo que declara el certificado', () => {
  assert.deepEqual(leerCalculo(ESTIMADO), { propuesto: 80_000, declarado: 0 })
  assert.deepEqual(leerCalculo(deuda(1_250_000)), { propuesto: 1_250_000, declarado: 1_250_000 })
  assert.deepEqual(leerCalculo(deuda(null)), { propuesto: null, declarado: 0 })
  assert.deepEqual(leerCalculo('Sin cálculo.'), { propuesto: null, declarado: 0 })
})

test('una deuda escrita en el certificado se puede retener hasta ese monto', () => {
  const r = revisar(deuda(350_000), ['declara_deuda'])
  assert.deepEqual([r.estado, r.tope, brechas(r)], ['respaldado', 350_000, 0])
  assert.equal(sePuedeAplicar(r, 350_000), true)
  assert.equal(sePuedeAplicar(r, 350_001), false)
  assert.equal(sePuedeAplicar(r, 0), false)
})

test('lo que pasa de la deuda escrita es una estimación: se advierte y se puede aprobar', () => {
  const r = revisar(deuda(50_000, 80_000), ['declara_deuda', 'sin_cotizar'])
  assert.deepEqual([r.estado, r.tope], ['con_brechas', 50_000])
  assert.match(r.que, /\$80\.000 es una estimación/)
  assert.equal(sePuedeAplicar(r, 80_000), true)
  assert.equal(sePuedeAplicar(r, 80_001), false)
})

test('una estimación sola queda sin respaldo, pero se puede aprobar hasta lo calculado', () => {
  const r = revisar(ESTIMADO, ['falta_f30_1', 'sin_cotizar'])
  assert.deepEqual([r.estado, r.tope], ['sin_respaldo', null])
  assert.match(r.titulo, /No pagues todavía/)
  assert.ok(brechas(r) > 0)
  assert.equal(sePuedeAplicar(r, 80_000), true)
  assert.equal(sePuedeAplicar(r, 80_001), false)
})

test('sin un motivo legal no hay respaldo', () => {
  // Nada abierto; y un certificado que sirve aunque la planilla no calce.
  for (const reglas of [[], ['dias_sin_cotizar']] as ReglaDelMes[][]) assert.equal(sePuedeAplicar(revisar(ESTIMADO, reglas), 80_000), false)
  // Todavía no vence el plazo para acreditar.
  const antes = revisar(ESTIMADO, ['falta_f30_1'], {}, '2026-12-05')
  assert.deepEqual([antes.estado, antes.tope], ['sin_respaldo', null])
  assert.equal(sePuedeAplicar(antes, 80_000), false)
})

test('una multa sin días ni UF no se puede aplicar', () => {
  const r = revisar(ESTIMADO, [], { tipo: 'multa', fundamento: 'Entró sin ingreso aprobado.', avisosPrevios: 2 })
  assert.equal(r.estado, 'sin_respaldo')
  assert.equal(sePuedeAplicar(r, 90_000), false)
})

test('una amonestación necesita el aviso previo que pide el contrato', () => {
  assert.equal(revisar(ESTIMADO, [], { tipo: 'amonestacion', avisosPrevios: 3 }).estado, 'respaldado')
  assert.equal(revisar(ESTIMADO, [], { tipo: 'amonestacion', avisosPrevios: 0 }).estado, 'con_brechas')
})
