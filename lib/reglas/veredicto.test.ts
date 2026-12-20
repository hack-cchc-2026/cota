import assert from 'node:assert/strict'
import { test } from 'node:test'
import { empiezaPorLoQueCumple } from './veredicto'

test('una descripción que empieza por lo que cumple se rechaza', () => {
  for (const texto of [
    'De lunes a viernes la jornada cae dentro del horario y las horas semanales (39 sin colación) no pasan el máximo. El sábado de 9:00 a 13:00 queda fuera del horario de la obra.',
    'El lugar coincide con la obra. Falta el anexo de traslado.',
    'La función de maestro pintor cumple con la faena; el plazo no tiene fecha.',
  ]) {
    assert.equal(empiezaPorLoQueCumple(texto), true, texto)
  }
})

test('una descripción que nombra el problema primero pasa', () => {
  for (const texto of [
    'El sábado de 9:00 a 13:00 queda fuera del horario de la obra. De lunes a viernes cae dentro.',
    'La función «jornal, trabajos varios en obra» es tan genérica que no se sabe qué hace; no se puede decir que cubre la pintura.',
    'El contrato dice «hasta el término de la obra», sin fecha.',
    'La jornada cae dentro del horario, pero suma 45 horas, más que el máximo de 42.',
    'El lugar de trabajo no coincide con la obra Edificio Torre B.',
    'La jornada suma 45 horas semanales, pasa el máximo de 42.',
  ]) {
    assert.equal(empiezaPorLoQueCumple(texto), false, texto)
  }
})
