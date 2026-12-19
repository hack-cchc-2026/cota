import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planDeCasos, type CasoExistente } from './seguimiento'

const HOY = '2026-12-22'
const CLAVE = 'contrato_por_vencer:a1:2026-12-24'
const caso = (resto: Partial<CasoExistente> = {}): CasoExistente => ({
  clave: CLAVE,
  tipo: 'contrato_por_vencer',
  estado: 'esperando_aprobacion',
  plazo: '2026-12-22',
  recordado: false,
  ...resto,
})

test('una situación nueva se abre', () => {
  assert.deepEqual(planDeCasos({ hoy: HOY, situaciones: [CLAVE], casos: [] }).abrir, [CLAVE])
})

test('con la propuesta rechazada, el caso vuelve a abrirse para proponer otra cosa', () => {
  const plan = planDeCasos({ hoy: HOY, situaciones: [CLAVE], casos: [caso({ estado: 'abierto' })] })
  assert.deepEqual(plan.abrir, [CLAVE])
})

test('antes del plazo se espera', () => {
  const plan = planDeCasos({ hoy: '2026-12-21', situaciones: [CLAVE], casos: [caso()] })
  assert.deepEqual(plan.esperar, [CLAVE])
})

test('al vencer el plazo se recuerda, y la segunda vez se escala', () => {
  const primero = planDeCasos({ hoy: HOY, situaciones: [CLAVE], casos: [caso()] })
  assert.deepEqual(primero.seguir, [{ clave: CLAVE, paso: 'recordar', motivo: 'sin_respuesta' }])
  const segundo = planDeCasos({ hoy: HOY, situaciones: [CLAVE], casos: [caso({ recordado: true })] })
  assert.equal(segundo.seguir[0]?.paso, 'escalar')
})

test('un caso escalado no se vuelve a escalar', () => {
  const plan = planDeCasos({ hoy: HOY, situaciones: [CLAVE], casos: [caso({ estado: 'escalado' })] })
  assert.deepEqual(plan.esperar, [CLAVE])
})

test('si la situación desaparece antes de vencer, se resolvió y se cierra', () => {
  const plan = planDeCasos({ hoy: HOY, situaciones: [], casos: [caso()] })
  assert.deepEqual(plan.cerrar, [{ clave: CLAVE, motivo: 'se_resolvio' }])
})

test('si desaparece porque ya venció, se escala', () => {
  const plan = planDeCasos({ hoy: '2026-12-26', situaciones: [], casos: [caso()] })
  assert.deepEqual(plan.seguir, [{ clave: CLAVE, paso: 'escalar', motivo: 'vencio' }])
})

test('quien vuelve a marcar cierra su caso de ausencias', () => {
  const ausencias = caso({ clave: 'ausencias_repetidas:a1:2026-12-17', tipo: 'ausencias_repetidas' })
  const plan = planDeCasos({ hoy: HOY, situaciones: [], casos: [ausencias] })
  assert.deepEqual(plan.cerrar, [{ clave: ausencias.clave, motivo: 'volvio_a_marcar' }])
})

test('una desvinculación no la toca el parte', () => {
  const otro = caso({ clave: 'desvinculacion:a1:2026-12-31', tipo: 'desvinculacion' })
  const plan = planDeCasos({ hoy: HOY, situaciones: [], casos: [otro] })
  assert.deepEqual(plan, { abrir: [], seguir: [], cerrar: [], esperar: [] })
})
