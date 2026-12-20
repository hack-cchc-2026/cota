import assert from 'node:assert/strict'
import { test } from 'node:test'
import { problemaDeJornada } from './jornada'

const OBRA = 'lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas'

test('el hallazgo nombra el tramo que queda fuera del horario de la obra', () => {
  assert.deepEqual(
    problemaDeJornada(
      'La jornada será de lunes a viernes de 8:00 a 16:00 horas, con una hora de colación no imputable a la jornada, y sábado de 9:00 a 13:00 horas.',
      OBRA,
    ),
    { fuera: 'El sábado de 9:00 a 13:00 queda fuera del horario de la obra.', exceso: null },
  )
  assert.equal(
    problemaDeJornada('lunes a viernes de 7:30 a 16:00 horas', OBRA).fuera,
    'De lunes a viernes de 7:30 a 8:00 queda fuera del horario de la obra.',
  )
  assert.equal(
    problemaDeJornada('lunes a viernes de 7:30 a 17:00 horas y sábado de 9:00 a 13:00 horas', OBRA).fuera,
    'De lunes a viernes de 7:30 a 8:00, el viernes de 16:00 a 17:00 y el sábado de 9:00 a 13:00 quedan fuera del horario de la obra.',
  )
})

test('las horas de más se dicen con su número', () => {
  assert.deepEqual(problemaDeJornada('lunes a viernes de 8:00 a 18:00 horas', 'lunes a viernes de 7:00 a 19:00 horas'), {
    fuera: null,
    exceso: 'La jornada suma 50 horas semanales sin la colación, más que el máximo de 42.',
  })
})

test('si el código no alcanza a leer la jornada, no dice nada', () => {
  assert.deepEqual(problemaDeJornada('la que fije el Empleador', OBRA), { fuera: null, exceso: null })
})
