import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CRITERIOS, fuentesDeRetencion, revisionDeFuentes, type Conectores } from './fuentes'
import { revisarFuentes, sigueIgual } from './fuentes/revisar'

const guardadas = fuentesDeRetencion()
const NADA: Conectores = { leyes: null, sentencias: null }
const sentencia = {
  rol: '99.001-2026',
  tribunal: 'Corte Suprema',
  fecha: '2026-12-01',
  resumen: 'Sentencia inventada.',
  enlace: 'https://ejemplo.cl/99001',
}

test('cada criterio tiene al menos una fuente y las claves no se repiten', () => {
  for (const criterio of CRITERIOS) assert.ok(guardadas.fuentes.some((f) => f.criterios.includes(criterio)), criterio)
  assert.equal(new Set(guardadas.fuentes.map((f) => f.clave)).size, guardadas.fuentes.length)
})

test('toda norma trae su cita y con qué volver a pedirla', () => {
  for (const f of guardadas.fuentes) if (f.clase === 'ley' || f.clase === 'reglamento') assert.ok(f.cita && f.leychile, f.clave)
})

test('sin conectar, queda la copia guardada', async () => {
  const revision = await revisionDeFuentes()
  assert.deepEqual([revision.leyes, revision.sentencias, revision.nuevas.length], ['sin_conectar', 'sin_conectar', 0])
  assert.ok(revision.fuentes.every((f) => f.revision === 'guardada'))
})

test('la cita se reconoce aunque LeyChile meta notas y saltos de línea', () => {
  assert.ok(sigueIgual('obligaciones que a éstos correspondan [...] de sus trabajadores', 'obligaciones que a éstosNOTA:\ncorrespondan respecto\nde sus  trabajadores.'))
  assert.ok(!sigueIgual('podrá retener', 'deberá retener'))
})

test('si la ley cambió, se avisa', async () => {
  const leyes = { leer: async () => 'Un texto que no tiene nada que ver.' }
  const revision = await revisarFuentes(guardadas, { ...NADA, leyes })
  assert.ok(revision.fuentes.filter((f) => f.leychile).every((f) => f.revision === 'cambio'))
})

test('las sentencias nuevas se suman, sin repetir las conocidas ni aceptar las mal formadas', async () => {
  const sentencias = {
    buscar: async () => [sentencia, { ...sentencia, rol: '53995-2024' }, { ...sentencia, rol: '53.995-2024' }, { ...sentencia, enlace: 'javascript:alert(1)' }],
  }
  const { nuevas } = await revisarFuentes({ ...guardadas, consultas: guardadas.consultas.slice(0, 1) }, { ...NADA, sentencias })
  assert.deepEqual(nuevas.map(({ rol, criterio }) => [rol, criterio]), [['99.001-2026', 'acreditacion']])
})

test('si una API falla o no contesta, el análisis sale igual', async () => {
  const conectores: Conectores = {
    leyes: { leer: () => { throw new Error('sin cuota') } },
    sentencias: { buscar: () => new Promise(() => {}) },
  }
  const revision = await revisarFuentes(guardadas, conectores, 20)
  assert.deepEqual([revision.leyes, revision.sentencias], ['sin_respuesta', 'sin_respuesta'])
  assert.equal(revision.fuentes.length, guardadas.fuentes.length)
})
