import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ReglasDeJornada, revisarDiasDelAcuerdo } from './acuerdos'

const reglas = ReglasDeJornada.parse(
  JSON.parse(readFileSync(new URL('../../contenido/legal/jornada.json', import.meta.url), 'utf8')),
)
const HORARIO = 'lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas'
const claves = (r: ReturnType<typeof revisarDiasDelAcuerdo>) => r.puntos.map((p) => p.clave).sort()

test('el 31 libre que se recupera un sábado: fuera del horario y la semana pasa del máximo', () => {
  const r = revisarDiasDelAcuerdo({
    hoy: '2026-12-19',
    dias: [
      { fecha: '2026-12-31', que: 'no_se_trabaja', horas: null },
      { fecha: '2027-01-09', que: 'se_recupera', horas: null },
    ],
    horarioObra: HORARIO,
    colacionMinutos: 60,
    reglas,
  })
  assert.equal(r.horasPorRecuperar, 8.5)
  assert.deepEqual(claves(r), [
    'avisar_a_los_trabajadores',
    'fuera_del_horario_de_la_obra',
    'no_cambia_contratos',
    'recuperar_no_es_permiso',
    'sobre_jornada_semanal',
  ])
  const semana = r.puntos.find((p) => p.clave === 'sobre_jornada_semanal')!
  assert.match(semana.detalle!, /suma 41 horas.*llega a 49\.5/)
  assert.equal(semana.porConfirmar, reglas.puntos.find((p) => p.clave === semana.clave)!.por_confirmar)
})

test('recuperar en domingo o en una fecha pasada se marca', () => {
  const r = revisarDiasDelAcuerdo({
    hoy: '2026-12-19',
    dias: [
      { fecha: '2026-12-18', que: 'no_se_trabaja', horas: null },
      { fecha: '2027-01-10', que: 'se_recupera', horas: 4 },
    ],
    horarioObra: HORARIO,
    reglas,
  })
  assert.ok(claves(r).includes('fecha_pasada'))
  assert.ok(claves(r).includes('domingo_o_feriado'))
})

test('sin el horario de la obra no se inventan horas', () => {
  const r = revisarDiasDelAcuerdo({
    hoy: '2026-12-19',
    dias: [
      { fecha: '2026-12-31', que: 'no_se_trabaja', horas: null },
      { fecha: '2027-01-09', que: 'se_recupera', horas: null },
    ],
    horarioObra: null,
    reglas,
  })
  assert.equal(r.horasPorRecuperar, null)
  assert.ok(!claves(r).includes('sobre_jornada_semanal'))
  assert.ok(!claves(r).includes('fuera_del_horario_de_la_obra'))
})

test('una jornada corta recuperada dentro del horario y sin pasar el máximo solo deja los avisos', () => {
  const r = revisarDiasDelAcuerdo({
    hoy: '2026-12-19',
    dias: [
      { fecha: '2027-01-04', que: 'jornada_corta', horas: 4.5 },
      { fecha: '2027-01-05', que: 'se_recupera', horas: 8.5 },
    ],
    horarioObra: HORARIO,
    colacionMinutos: 60,
    reglas,
  })
  assert.deepEqual(claves(r), ['avisar_a_los_trabajadores', 'no_cambia_contratos', 'recuperar_no_es_permiso'])
})
