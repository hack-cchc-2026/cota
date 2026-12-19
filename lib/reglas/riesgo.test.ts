import assert from 'node:assert/strict'
import { test } from 'node:test'
import { anosDeServicio, compararEscenarios, explicarRiesgo, type Afectado } from './index'

const CARLOS: Afectado = { nombre: 'Carlos Fuentes', sueldo: 600_000, desde: '2026-10-01' }
const HERNAN: Afectado = { nombre: 'Hernán Poblete', sueldo: 700_000, desde: '2024-10-01' }
const hoy = '2026-12-10'
const montos = (r: ReturnType<typeof compararEscenarios>) => r.escenarios.map((e) => e.sinCubrir)

test('los tres caminos: pagar lo adeudado, solo retener y pagar igual', () => {
  const riesgo = compararEscenarios({ deuda: 119_000, afectados: [CARLOS], hoy })
  // 6 meses de juicio y 1 de aviso; con menos de un año no hay años de servicio.
  assert.equal(riesgo.juicio?.monto, 7 * 600_000)
  assert.deepEqual(montos(riesgo), [0, 4_200_000, 4_319_000])
})

test('los años de servicio suman solo a quien los tiene', () => {
  const { juicio } = compararEscenarios({ deuda: 0, afectados: [CARLOS, HERNAN], hoy })
  assert.deepEqual(juicio?.conceptos.map((c) => c.monto), [7_800_000, 1_300_000, 1_400_000])
})

test('una fracción de más de seis meses cuenta como un año, desde el primer año', () => {
  assert.equal(anosDeServicio('2026-01-10', '2026-12-10'), 0)
  assert.equal(anosDeServicio('2025-12-10', '2026-12-10'), 1)
  assert.equal(anosDeServicio('2025-12-11', '2026-12-10'), 0)
  assert.equal(anosDeServicio('2025-06-10', '2026-12-10'), 1)
  assert.equal(anosDeServicio('2025-06-09', '2026-12-10'), 2)
})

test('hay un tope de años', () => {
  const { juicio } = compararEscenarios({ deuda: 0, afectados: [{ ...CARLOS, desde: '2000-01-01' }], hoy })
  assert.equal(juicio?.conceptos.at(-1)?.monto, 11 * 600_000)
})

test('sin un sueldo no se inventa: se dice a quién no incluye', () => {
  const riesgo = compararEscenarios({ deuda: 50_000, afectados: [CARLOS, { ...HERNAN, sueldo: null }], hoy })
  assert.equal(riesgo.juicio?.monto, 4_200_000)
  assert.match(riesgo.supuestos.join(' '), /no conozco su sueldo: Hernán Poblete/)

  const ninguno = compararEscenarios({ deuda: 50_000, afectados: [{ ...CARLOS, sueldo: null }], hoy })
  assert.deepEqual(montos(ninguno), [0, null, null])
  assert.equal(explicarRiesgo(ninguno), null)
})

test('sin el monto de la deuda, solo se calcula lo que no depende de ella', () => {
  assert.deepEqual(montos(compararEscenarios({ deuda: null, afectados: [CARLOS], hoy })), [null, 4_200_000, null])
})

test('el texto muestra los montos y dice que es una estimación por confirmar', () => {
  const texto = explicarRiesgo(compararEscenarios({ deuda: 119_000, afectados: [CARLOS], hoy }))!
  assert.match(texto, /Pagar el estado de pago sin retener: \$4\.319\.000/)
  assert.match(texto, /estimación/)
  assert.match(texto, /por confirmar con el abogado/)
  // Con un solo afectado, el mes de aviso es su sueldo.
  assert.doesNotMatch(texto, /600\.000/)
})
