import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ausenciasSeguidas, situacionesDelParte, type TrabajadorDelParte } from './parte'

const HOY = '2026-12-19'
const fecha = (f: string) => ({ fecha: f, documentoId: 'doc', pagina: 1, texto: f })
const MARCO = { termino: fecha('2027-04-30') }
const trabajador = (resto: Partial<TrabajadorDelParte> = {}): TrabajadorDelParte => ({
  asignacionId: 'a1',
  nombre: 'Rosa Muñoz',
  contrato: null,
  papeles: [],
  diasMarcados: [],
  ...resto,
})

test('un contrato que vence en 5 días con la faena siguiendo pide prórroga', () => {
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [trabajador({ contrato: fecha('2026-12-24') })],
    diasConAsistencia: [],
  })
  assert.equal(s?.tipo, 'contrato_por_vencer')
  assert.equal(s?.clave, 'contrato_por_vencer:a1:2026-12-24')
  assert.equal(s && 'faltan' in s ? s.faltan : null, 5)
})

test('si la faena termina el mismo día, se avisa el término', () => {
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: { termino: fecha('2026-12-24') },
    trabajadores: [trabajador({ contrato: fecha('2026-12-24') })],
    diasConAsistencia: [],
  })
  assert.equal(s?.tipo, 'termino_de_contrato')
})

test('sin fecha de término de la faena no se afirma que sigue', () => {
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: { termino: null },
    trabajadores: [trabajador({ contrato: fecha('2026-12-24') })],
    diasConAsistencia: [],
  })
  assert.equal(s?.tipo, 'termino_de_contrato')
})

test('lo que vence después del horizonte o ya venció no entra', () => {
  const s = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [
      trabajador({ contrato: fecha('2027-01-15') }),
      trabajador({ asignacionId: 'a2', contrato: fecha('2026-12-18') }),
    ],
    diasConAsistencia: [],
  })
  assert.deepEqual(s, [])
})

test('un examen de altura por vencer abre su propia situación', () => {
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [trabajador({ papeles: [{ ...fecha('2026-12-27'), papel: 'examen de altura' }] })],
    diasConAsistencia: [],
  })
  assert.equal(s?.tipo, 'papel_por_vencer')
})

test('se ordena por lo que vence primero', () => {
  const s = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [
      trabajador({ asignacionId: 'a1', nombre: 'Ana', contrato: fecha('2026-12-28') }),
      trabajador({ asignacionId: 'a2', nombre: 'Beto', contrato: fecha('2026-12-21') }),
    ],
    diasConAsistencia: [],
  })
  assert.deepEqual(
    s.map((x) => x.asignacionId),
    ['a2', 'a1'],
  )
})

test('dos días de trabajo seguidos sin marcar son ausencias repetidas', () => {
  const dias = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [trabajador({ diasMarcados: ['2026-12-14', '2026-12-15', '2026-12-16'] })],
    diasConAsistencia: dias,
  })
  assert.equal(s?.tipo, 'ausencias_repetidas')
  assert.equal(s?.clave, 'ausencias_repetidas:a1:2026-12-17')
})

test('un solo día sin marcar no preocupa, ni quien nunca marcó', () => {
  const dias = ['2026-12-17', '2026-12-18']
  assert.deepEqual(ausenciasSeguidas(dias, ['2026-12-17'], HOY), ['2026-12-18'])
  assert.deepEqual(ausenciasSeguidas(dias, [], HOY), [])
  assert.deepEqual(ausenciasSeguidas(dias, ['2026-12-18'], HOY), [])
})

test('una ausencia larga conserva su clave y no se confunde con el fin del contrato', () => {
  const dias = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-10', '2026-12-18']
  const situaciones = (hoy: string, contrato: string) =>
    situacionesDelParte({
      hoy,
      marco: MARCO,
      trabajadores: [trabajador({ contrato: fecha(contrato), diasMarcados: ['2026-11-30'] })],
      diasConAsistencia: dias,
    }).map((s) => s.clave)
  assert.deepEqual(situaciones('2026-12-03', '2027-04-30'), ['ausencias_repetidas:a1:2026-12-01'])
  assert.deepEqual(situaciones(HOY, '2027-04-30'), ['ausencias_repetidas:a1:2026-12-01'])
  assert.deepEqual(situaciones(HOY, '2026-11-30'), [])
})

// Código del Trabajo art. 159 n.º 4 y 5. POR CONFIRMAR CON EL ABOGADO.
const limiteDe = (resto: Partial<TrabajadorDelParte>) => {
  const [s] = situacionesDelParte({
    hoy: HOY,
    marco: MARCO,
    trabajadores: [trabajador({ contrato: fecha('2026-12-24'), inicio: '2026-11-02', ...resto })],
    diasConAsistencia: [],
  })
  return s && 'limiteLegal' in s ? s.limiteLegal : 'sin situación'
}

test('la primera prórroga dentro del año no tiene límite legal', () => {
  assert.equal(limiteDe({ prorrogasPrevias: 0 }), null)
})

test('ya prorrogado una vez: una segunda renovación lo vuelve indefinido', () => {
  assert.equal(limiteDe({ prorrogasPrevias: 1 }), 'segunda_renovacion')
})

test('si la prórroga pasa de un año desde el inicio, no se propone', () => {
  assert.equal(limiteDe({ inicio: '2026-03-01' }), 'pasa_de_un_ano')
  assert.equal(limiteDe({ inicio: '2026-05-01' }), null)
})

test('un contrato por obra no se prorroga por fecha', () => {
  assert.equal(limiteDe({ porObra: true }), 'contrato_por_obra')
})
