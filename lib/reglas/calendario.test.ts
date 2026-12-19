import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  leerHorario,
  novedadesDesde,
  recordarMesDesde,
  seTrabaja,
  siguienteHabil,
  type Calendario,
  type CambioDeDia,
} from './index'

// El calendario de contenido/obra/calendario-ejemplo.md: el 31 no se trabaja y se recupera el 26.
const normal: Calendario = {
  horario: leerHorario('lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas'),
  desde: '2026-11-02',
  hasta: '2027-04-30',
}
const cambio = (fecha: string, que: CambioDeDia['que'], desde: string | null = null, hasta: string | null = null) => ({
  fecha,
  que,
  desde,
  hasta,
})
const acordado: Calendario = {
  ...normal,
  cambios: [cambio('2026-12-31', 'no_se_trabaja'), cambio('2026-12-26', 'se_recupera', '08:00', '12:00')],
}
const ver = (hoy: string, calendario: Calendario) =>
  novedadesDesde(hoy, calendario).map((n) => `${n.fecha.slice(5)} ${n.que}`)

test('un acuerdo cambia qué días abre la obra', () => {
  assert.equal(seTrabaja('2026-12-31', normal), true)
  assert.equal(seTrabaja('2026-12-31', acordado), false)
  assert.equal(seTrabaja('2026-12-26', normal), false)
  assert.equal(seTrabaja('2026-12-26', acordado), true)
  assert.equal(seTrabaja('2026-12-25', { ...normal, cambios: [cambio('2026-12-25', 'se_recupera')] }), false)
  assert.equal(seTrabaja('2027-05-03', { ...normal, cambios: [cambio('2027-05-03', 'se_recupera')] }), false)
})

test('si se acuerda dos veces el mismo día, vale lo último', () => {
  const cambios = [cambio('2026-12-30', 'no_se_trabaja'), cambio('2026-12-30', 'jornada_corta', null, '13:00')]
  assert.equal(seTrabaja('2026-12-30', { ...normal, cambios }), true)
})

test('se recuerda el día de trabajo anterior, no la noche antes', () => {
  assert.deepEqual(ver('2026-12-23', acordado), [])
  assert.deepEqual(ver('2026-12-24', acordado), ['12-25 feriado', '12-26 se_recupera'])
  // El 25 no hay nadie en la obra y desde el 26 lo que sigue es normal.
  assert.deepEqual(ver('2026-12-25', acordado), [])
  assert.deepEqual(ver('2026-12-26', acordado), [])
  assert.deepEqual(ver('2026-12-30', acordado), ['12-31 no_se_trabaja', '01-01 feriado'])
})

test('sin acuerdos solo se recuerdan los feriados que caen en día de trabajo', () => {
  assert.deepEqual(ver('2026-12-24', normal), ['12-25 feriado'])
  assert.deepEqual(ver('2026-12-18', normal), [])
  // El 15 de agosto de 2026 cae en sábado.
  assert.deepEqual(ver('2026-08-14', { horario: normal.horario }), [])
})

test('una fecha escrita en palabras no deja la obra cerrada', () => {
  const enPalabras = { ...normal, desde: 'al entregar el terreno', hasta: 'hasta el término de la obra' }
  assert.equal(seTrabaja('2026-12-14', enPalabras), true)
})

test('terminada la faena no se recuerda nada', () => {
  assert.deepEqual(ver('2027-04-30', normal), [])
})

test('los papeles del mes se recuerdan el día 5 o el hábil que sigue', () => {
  // El 5 de diciembre de 2026 es sábado.
  assert.equal(recordarMesDesde('2026-11'), '2026-12-07')
  assert.equal(recordarMesDesde('2026-12'), '2027-01-05')
  assert.equal(siguienteHabil('2026-12-25'), '2026-12-28')
})
