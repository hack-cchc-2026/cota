import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { citar, Respaldo, Respaldos, respaldosPara } from './respaldos'

const leer = (archivo: string) => JSON.parse(readFileSync(`contenido/legal/${archivo}`, 'utf8'))
const { respaldos, sin_respaldo } = Respaldos.parse(leer('respaldos.json'))

// Los temas que no son una regla de desvinculacion.json ni de jornada.json, y los riesgos que arma
// el código en lib/reglas/desvinculacion.ts.
const OTRAS = [
  'retencion',
  'papeles_del_mes',
  'responsabilidad_del_mandante',
  'quien_manda_a_los_trabajadores',
  'que_puede_ver_el_mandante',
  'fecha_distinta_del_contrato',
  'faena_sigue',
  'licencia_sin_revisar',
  'hechos_por_acreditar',
  'aviso_corto',
]

const EJEMPLO: Respaldo = {
  clave: 'ejemplo',
  reglas: ['retencion'],
  para: ['mandante'],
  documento: 'Dirección del Trabajo, Dictamen N° 1/1',
  fecha: '2007-08-27',
  dice: 'Dice algo.',
  limite: 'Hasta aquí llega.',
  pregunta: '¿Está bien?',
  enlace: 'https://www.dt.gob.cl/algo.pdf',
  estado: 'por_confirmar',
  respuesta: null,
}

test('cada respaldo sostiene una regla que existe, sin claves repetidas', () => {
  const { causales, impedimentos, pasos } = leer('desvinculacion.json')
  const { puntos } = leer('jornada.json')
  const conocidas = new Set([...[...causales, ...impedimentos, ...pasos, ...puntos].map((r) => r.clave), ...OTRAS])
  for (const regla of [...respaldos.flatMap((r) => r.reglas), ...sin_respaldo.map((s) => s.regla)]) {
    assert.ok(conocidas.has(regla), `no existe la regla ${regla}`)
  }
  assert.equal(new Set(respaldos.map((r) => r.clave)).size, respaldos.length)
})

test('los enlaces son de la fuente oficial', () => {
  for (const r of respaldos) assert.match(r.enlace, /^https:\/\/www\.(dt\.gob|bcn|suseso)\.cl\//)
})

test('de retenciones y de responsabilidad no se le habla al contratista', () => {
  for (const r of respaldosPara(respaldos, 'contratista')) assert.doesNotMatch(citar(r), /retenci|retener|solidari|subsidiari/i)
})

test('lo que falta confirmar se cita diciéndolo, y lo confirmado sin esa advertencia', () => {
  const texto = 'Dirección del Trabajo, Dictamen N° 1/1, del 27 de agosto de 2007: Dice algo. Hasta aquí llega.'
  assert.equal(citar(EJEMPLO), `${texto} Por confirmar con el abogado. ${EJEMPLO.enlace}`)
  assert.equal(citar({ ...EJEMPLO, estado: 'confirmado' }), `${texto} ${EJEMPLO.enlace}`)
  assert.doesNotMatch(citar(EJEMPLO), /¿/)
})

test('lo descartado no se cita, y solo se cita lo de esa regla y ese lado', () => {
  assert.equal(respaldosPara([EJEMPLO], 'mandante', ['retencion']).length, 1)
  assert.equal(respaldosPara([EJEMPLO], 'mandante', ['fuero']).length, 0)
  assert.equal(respaldosPara([EJEMPLO], 'contratista').length, 0)
  assert.equal(respaldosPara([{ ...EJEMPLO, estado: 'descartado' }], 'mandante').length, 0)
})

test('confirmar o descartar pide la respuesta del abogado con su fecha', () => {
  assert.equal(Respaldo.safeParse({ ...EJEMPLO, estado: 'confirmado' }).success, false)
  const respuesta = { fecha: '2026-12-19', nota: 'Sigue vigente.' }
  assert.equal(Respaldo.safeParse({ ...EJEMPLO, estado: 'confirmado', respuesta }).success, true)
})
