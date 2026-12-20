import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FichaMensual, FilaMensual } from '../tipos'
import type { Porcentajes } from '../riesgo/calculo'
import { cruzarMes, limiteDelMes, mesAnterior, nombreDelMes, sinMontos, type MesACruzar } from './index'

const JORGE = { asignacionId: 'jorge', nombre: 'Jorge Muñoz Sepúlveda', rut: '11.238.745-5', dias: 21, sueldo: 900_000 }
const CARLOS = { asignacionId: 'carlos', nombre: 'Carlos Fuentes Araya', rut: '15.326.748-0', dias: 16, sueldo: 900_000 }
const HERNAN = { asignacionId: 'hernan', nombre: 'Hernán Poblete Garrido', rut: '13.765.482-2', dias: 11, sueldo: 900_000 }

// Una tasa redonda para que la cuenta se lea: 30.000 al día × 20 % = 6.000 por día sin cotizar.
const PORCENTAJES: Porcentajes = {
  nota: '',
  diasDelMes: 30,
  descuentosAlTrabajador: [{ nombre: 'AFP', porcentaje: 10, porConfirmar: true }],
  cargoDelEmpleador: [{ nombre: 'Seguro', porcentaje: 10, porConfirmar: true }],
}

const fila = (
  { nombre, rut }: { nombre: string; rut: string },
  dias: number,
  cambios: Partial<FilaMensual> = {},
): FilaMensual => ({
  nombre,
  rut,
  dias: String(dias),
  monto: String(dias * 9000),
  ilegibles: [],
  pagina: 1,
  texto: `${nombre} ${dias}`,
  ...cambios,
})

const papel = (clase: FichaMensual['clase'], cambios: Partial<FichaMensual> = {}) => ({
  documentoId: clase,
  ficha: {
    clase,
    periodo: '2026-11',
    empresa: 'Pinturas Soto Limitada',
    empresaRut: '77.153.294-2',
    obra: 'Edificio Torre B',
    encabezado: { pagina: 1, texto: 'Noviembre de 2026' },
    deudas: [],
    filas: [],
    ...cambios,
  },
})

function cruzar(papeles: MesACruzar['papeles'], trabajados: MesACruzar['trabajados'] = [JORGE, CARLOS, HERNAN], ausentes?: MesACruzar['ausentes']) {
  const { hallazgos, cierres, retencion } = cruzarMes({
    periodo: '2026-11',
    contratista: { nombre: 'Pinturas Soto Limitada', rut: '77.153.294-2' },
    obra: 'Edificio Torre B',
    trabajados,
    ausentes,
    papeles,
    porcentajes: PORCENTAJES,
  })
  return { reglas: hallazgos.map((h) => `${h.regla}:${h.asignacionId ?? ''}`), hallazgos, cierres, retencion }
}

const TODOS = [fila(JORGE, 21), fila(CARLOS, 16), fila(HERNAN, 11)]
const planilla = (filas: FilaMensual[]) => papel('planilla_cotizaciones', { filas })

test('un mes cuadrado no tiene hallazgos ni retención', () => {
  const { reglas, retencion, cierres } = cruzar([papel('f30_1'), planilla(TODOS)])
  assert.deepEqual(reglas, [])
  assert.equal(retencion, null)
  assert.deepEqual(cierres.map((c) => c.diasCotizados), [21, 16, 11])
})

test('si toda su gente estaba ausente y falta la planilla, se pide la planilla y no la asistencia', () => {
  assert.deepEqual(cruzar([papel('f30_1')], [], [CARLOS]).reglas, ['falta_planilla:'])
  assert.deepEqual(cruzar([papel('f30_1')], []).reglas, ['falta_planilla:', 'sin_asistencia:'])
  // Nadie trabajó: no hay pago de ese mes que retener.
  assert.equal(cruzar([papel('f30_1')], [], [CARLOS]).retencion, null)
  assert.notEqual(cruzar([papel('f30_1')], []).retencion, null)
  // Si la planilla trae a alguien más, ahí sí falta saber si vino.
  assert.deepEqual(cruzar([papel('f30_1'), planilla([fila(CARLOS, 16), fila(JORGE, 21)])], [], [CARLOS]).reglas, ['sin_asistencia:'])
})

test('situación 02: uno con menos días y otro que no aparece', () => {
  const { reglas, retencion, hallazgos } = cruzar([
    papel('f30_1'),
    planilla([fila(JORGE, 21), fila(CARLOS, 10)]),
  ])
  assert.deepEqual(reglas, ['dias_sin_cotizar:carlos', 'sin_cotizar:hernan'])
  assert.match(hallazgos[0]!.descripcion, /16 días .* 10 cotizados/)
  // La misma cuenta del monto en riesgo de la obra: sueldo ÷ 30 × días sin cotizar × porcentajes.
  assert.equal(retencion?.monto, (6 + 11) * 6000)
  assert.deepEqual(retencion?.detalle.map((d) => d.dias), [6, 11])
})

test('quien no tiene sueldo en el contrato no entra en la estimación', () => {
  const sinSueldo = { ...HERNAN, sueldo: null }
  const { retencion } = cruzar([papel('f30_1'), planilla([fila(JORGE, 21), fila(CARLOS, 10)])], [JORGE, CARLOS, sinSueldo])
  assert.equal(retencion?.monto, 6 * 6000)
  assert.deepEqual(retencion?.detalle.map((d) => d.conSueldo), [true, false])
  const { retencion: nadie } = cruzar([papel('f30_1'), planilla([fila(JORGE, 21)])], [JORGE, sinSueldo])
  assert.equal(nadie?.monto, null)
})

test('sin papeles no se acusa a nadie de no estar cotizado', () => {
  const { reglas, cierres, retencion } = cruzar([])
  assert.deepEqual(reglas, ['falta_f30_1:', 'falta_planilla:'])
  assert.equal(cierres[0]!.diasCotizados, null)
  assert.deepEqual(retencion, { monto: null, detalle: [], estimado: null, deudas: [] })
})

test('un papel de otro mes, otra empresa u otra obra no sirve, hasta que llega el bueno', () => {
  for (const mal of [
    { periodo: '2026-10' },
    { periodo: '' },
    { empresaRut: '76.412.835-4' },
    { obra: 'Edificio Las Lilas' },
  ]) {
    const malo = papel('f30_1', mal)
    assert.deepEqual(cruzar([malo, planilla(TODOS)]).reglas, ['papel_no_corresponde:'])
    assert.deepEqual(cruzar([malo, papel('f30_1'), planilla(TODOS)]).reglas, [])
  }
})

test('la planilla corregida reemplaza a la anterior', () => {
  const { reglas } = cruzar([
    papel('f30_1'),
    planilla([fila(JORGE, 21), fila(CARLOS, 10)]),
    planilla(TODOS),
  ])
  assert.deepEqual(reglas, [])
})

test('sin RUT en la planilla compara por nombre', () => {
  const sinRut = TODOS.map((f) => ({ ...f, rut: '' }))
  assert.deepEqual(cruzar([papel('f30_1'), planilla(sinRut)]).reglas, [])
  const apellidoPrimero = { ...sinRut[0]!, nombre: 'MUÑOZ SEPULVEDA, JORGE' }
  const { reglas } = cruzar([papel('f30_1'), planilla([apellidoPrimero, ...sinRut.slice(1)])])
  assert.deepEqual(reglas, [])
})

test('una fila que no se lee no prueba que alguien falte', () => {
  const borrosa = fila(HERNAN, 11, { rut: '', ilegibles: ['rut', 'dias'] })
  const { reglas, cierres } = cruzar([
    papel('f30_1'),
    planilla([fila(JORGE, 21), fila(CARLOS, 16), borrosa]),
  ])
  assert.deepEqual(reglas, ['fila_no_se_lee:'])
  assert.equal(cierres[2]!.diasCotizados, null)
})

test('una planilla sin los días no pasa por cuadrada', () => {
  const sinDias = TODOS.map((f) => ({ ...f, dias: '' }))
  const { reglas, retencion } = cruzar([papel('f30_1'), planilla(sinDias)])
  assert.deepEqual(reglas, ['fila_no_se_lee:', 'fila_no_se_lee:', 'fila_no_se_lee:'])
  assert.equal(retencion, null)
})

test('deuda declarada, gente de más y días sin pagar', () => {
  const deuda = { monto: '1250000', pagina: 1, texto: 'Deuda previsional $1.250.000' }
  const otro = { nombre: 'Mario Rojas Díaz', rut: '12.345.678-5' }
  const { reglas, hallazgos } = cruzar([
    papel('f30_1', { deudas: [deuda] }),
    planilla([...TODOS, fila(otro, 30)]),
    papel('planilla_pago', { filas: [fila(CARLOS, 12)] }),
  ])
  assert.deepEqual(reglas, ['declara_deuda:', 'dias_sin_pagar:carlos', 'cotizado_sin_asistencia:'])
  assert.match(hallazgos[0]!.descripcion, /\$1\.250\.000/)
})

const DEUDA = { monto: '1250000', pagina: 1, texto: 'Deuda previsional $1.250.000' }
const conDeuda = (...deudas: FichaMensual['deudas']) => papel('f30_1', { deudas })

test('una deuda declarada lleva a proponer retener, aunque los días calcen', () => {
  const { reglas, retencion, hallazgos } = cruzar([conDeuda(DEUDA), planilla(TODOS)])
  assert.deepEqual(reglas, ['declara_deuda:'])
  // Al contratista se le pide regularizarla, sin la cifra.
  assert.match(hallazgos[0]!.arreglo!.resumen, /F30-1 nuevo/)
  assert.equal(
    sinMontos(hallazgos[0]!.descripcion),
    'El F30-1 de noviembre de 2026 declara una deuda o un reclamo pendiente.',
  )
  assert.deepEqual(retencion, {
    monto: 1_250_000,
    detalle: [],
    estimado: null,
    deudas: [{ monto: 1_250_000, texto: DEUDA.texto }],
  })
})

test('la deuda declarada y los días sin cotizar no se suman: vale la mayor', () => {
  const faltanDias = planilla([fila(JORGE, 21), fila(CARLOS, 10), fila(HERNAN, 11)])
  assert.equal(cruzar([conDeuda(DEUDA), faltanDias]).retencion?.monto, 1_250_000)
  const chica = { ...DEUDA, monto: '20000' }
  assert.equal(cruzar([conDeuda(chica), faltanDias]).retencion?.monto, 6 * 6000)
})

test('si la deuda no dice cuánto es, la retención va sin monto', () => {
  const { retencion, hallazgos } = cruzar([conDeuda(DEUDA, { ...DEUDA, monto: '' }), planilla(TODOS)])
  assert.equal(retencion?.monto, null)
  assert.equal(retencion?.deudas.length, 2)
  assert.match(hallazgos[1]!.descripcion, /pendiente\.$/)
})

test('un F30-1 nuevo sin deuda reemplaza al que la declaraba, y una deuda de $0 no es deuda', () => {
  for (const papeles of [[conDeuda(DEUDA), papel('f30_1')], [conDeuda({ ...DEUDA, monto: '0' })]]) {
    const { reglas, retencion } = cruzar([...papeles, planilla(TODOS)])
    assert.deepEqual(reglas, [])
    assert.equal(retencion, null)
  }
})

test('si el F30-1 nombra a la gente, tiene que nombrarla a toda', () => {
  const { reglas } = cruzar([papel('f30_1', { filas: TODOS.slice(0, 2) }), planilla(TODOS)])
  assert.deepEqual(reglas, ['falta_en_f30_1:hernan'])
})

test('sin asistencia no hay con qué comparar', () => {
  assert.deepEqual(cruzar([papel('f30_1'), planilla(TODOS)], []).reglas, ['sin_asistencia:'])
})

test('quien tuvo todo el mes justificado puede estar cotizado sin marcar', () => {
  const papeles = [papel('f30_1'), planilla(TODOS)]
  assert.deepEqual(cruzar(papeles, [JORGE, CARLOS]).reglas, ['cotizado_sin_asistencia:'])
  assert.deepEqual(cruzar(papeles, [JORGE, CARLOS], [HERNAN]).reglas, [])
  // Estar justificado no tapa a otra persona, ni los días que alguien sí trabajó.
  assert.deepEqual(cruzar(papeles, [JORGE], [HERNAN]).reglas, ['cotizado_sin_asistencia:'])
  assert.deepEqual(cruzar([papel('f30_1'), planilla([fila(JORGE, 5), fila(HERNAN, 30)])], [JORGE], [HERNAN]).reglas, [
    'dias_sin_cotizar:jorge',
  ])
  // Si faltó toda su gente con justificación, tampoco falta la hoja de asistencia.
  assert.deepEqual(cruzar([papel('f30_1'), planilla([fila(HERNAN, 30)])], [], [HERNAN]).reglas, [])
})

test('mes que se cierra y su límite, también en el cambio de año', () => {
  assert.equal(mesAnterior('2026-12-10'), '2026-11')
  assert.equal(mesAnterior('2027-01-10'), '2026-12')
  assert.equal(limiteDelMes('2026-11'), '2026-12-10')
  assert.equal(limiteDelMes('2026-12'), '2027-01-10')
  assert.equal(nombreDelMes('2026-11'), 'noviembre de 2026')
})
