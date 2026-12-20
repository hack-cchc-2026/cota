import assert from 'node:assert/strict'
import { test } from 'node:test'
import { anosIndemnizables, aproximado, estimarRiesgo, loQueEstaEnJuego, sueldoPromedio, type DatosDelRiesgo } from './no-retener'

const BASE: DatosDelRiesgo = {
  sueldosImpagos: 4_900_000,
  cotizacionesImpagas: 3_200_000,
  porPagar: 18_000_000,
  personas: 4,
  sueldoMensual: 750_000,
  mesesEnLaObra: 14,
  mesesHastaElPago: 8,
}
const montos = (d: Partial<DatosDelRiesgo> = {}): Record<string, number> =>
  Object.fromEntries(estimarRiesgo({ ...BASE, ...d }).map(({ clave, monto }) => [clave, monto]))

test('los cuatro escenarios, con la cuenta hecha a mano', () => {
  assert.deepEqual(montos(), { retener: 0, deuda: 8_532_000, demanda: 18_982_000, nulidad: 42_982_000 })
})

test('sin deuda no hay escenarios', () => {
  assert.deepEqual(estimarRiesgo({ ...BASE, sueldosImpagos: 0, cotizacionesImpagas: 0 }), [])
})

test('si solo se deben sueldos, no hay despido nulo', () => {
  assert.deepEqual(Object.keys(montos({ cotizacionesImpagas: 0 })), ['retener', 'deuda', 'demanda'])
})

test('si nadie demanda queda solo la deuda', () => {
  assert.deepEqual(Object.keys(montos({ personas: 0 })), ['retener', 'deuda'])
})

test('lo que el estado de pago no alcanza a cubrir se dice en la alternativa de retener', () => {
  assert.equal(montos({ porPagar: 5_000_000 }).retener, 3_100_000)
  assert.equal(montos({ porPagar: null }).retener, 0)
})

test('años de servicio: desde un año, la fracción sobre seis meses suma uno y el tope es once', () => {
  assert.deepEqual([11, 12, 18, 19, 24, 200].map(anosIndemnizables), [0, 1, 1, 2, 2, 11])
})

test('las cifras se dicen redondeadas', () => {
  assert.deepEqual(
    [0, 830_400, 1_000_000, 8_100_000, 42_532_000, 1_234_000_000].map(aproximado),
    ['$0', '$830.000', '$1 millón', '$8,1 millones', '$42,5 millones', '$1.234 millones'],
  )
})

test('el ahorro es lo que se arriesga menos lo que habría que poner al retener', () => {
  const ahorros = (d: Partial<DatosDelRiesgo> = {}) => estimarRiesgo({ ...BASE, ...d }).map(({ ahorro }) => ahorro)
  assert.deepEqual(ahorros(), [0, 8_532_000, 18_982_000, 42_982_000])
  assert.deepEqual(ahorros({ porPagar: 5_000_000 }), [0, 5_432_000, 15_882_000, 39_882_000])
})

test('lo que está en juego parte con la mitad de la gente y un juicio con sentencia', () => {
  const [peor] = estimarRiesgo({ ...BASE, sueldosImpagos: 0, porPagar: null, personas: 4, mesesEnLaObra: 12, mesesHastaElPago: 11 }).slice(-1)
  assert.deepEqual(loQueEstaEnJuego({ deuda: 3_200_000, trabajadores: 8, sueldoMensual: 750_000 }), {
    deuda: 3_200_000,
    arriesga: peor!.monto,
    ahorra: peor!.monto,
    sinCubrir: 0,
  })
  assert.equal(loQueEstaEnJuego({ deuda: 0, trabajadores: 8, sueldoMensual: 750_000 }), null)
})

test('el sueldo es el promedio de los conocidos o uno supuesto', () => {
  assert.deepEqual(sueldoPromedio([600_000, null, 800_000]), { monto: 700_000, supuesto: false })
  assert.equal(sueldoPromedio([null]).supuesto, true)
})
