import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Cita } from '../tipos'
import { cruzarDia, type DiaACruzar, type Presencia } from './index'

const cita = (documentoId: string, texto: string): Cita => ({
  clase: 'cita',
  documentoId,
  pagina: 1,
  texto,
})

function persona(nombre: string, cambios: Partial<Presencia> = {}): Presencia {
  return {
    registroDiaId: nombre,
    nombre,
    rut: '1-9',
    marca: { entrada: '07:52', salida: '17:34', cita: cita('hoja', nombre) },
    declarada: { faena: 'Pintura de muros interiores' },
    contrato: { ingresoAprobado: true, apto: true, hasta: '2027-04-30', funcion: null },
    ...cambios,
  }
}

const marca = (entrada: string | null, salida: string | null) => ({
  entrada,
  salida,
  cita: cita('hoja', 'fila'),
})

function cruzar(personas: Presencia[], cambios: Partial<DiaACruzar> = {}) {
  const { hallazgos, pendientes } = cruzarDia({
    fecha: '2026-12-15',
    personas,
    asistenciaId: 'hoja',
    hayFicha: true,
    sinLeer: [],
    horario: cita(
      'marco',
      'de lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas',
    ),
    faena: { nombre: 'pintura interior y exterior', cita: cita('marco', 'pintura') },
    faenas: [{ nombre: 'pintura', oficios: ['pintor'] }],
    ...cambios,
  })
  return {
    hallazgos: hallazgos.map((h) => `${h.registroDiaId}:${h.regla}`),
    pendientes: pendientes.map((p) => `${p.registroDiaId}:${p.regla}`),
  }
}

const CUADRADO = { hallazgos: [], pendientes: [] }

test('un día sin problemas queda cuadrado', () => {
  assert.deepEqual(cruzar([persona('Carlos'), persona('Jorge')]), CUADRADO)
})

test('marca alguien que nadie tiene registrado, o sin ingreso aprobado', () => {
  const desconocido = persona('Pedro', { contrato: null, declarada: null })
  const sinAprobar = persona('Pablo', {
    contrato: { ingresoAprobado: false, apto: true, hasta: null, funcion: null },
  })
  assert.deepEqual(cruzar([persona('Carlos'), desconocido, sinAprobar]).hallazgos, [
    'Pedro:no_habilitado',
    'Pablo:no_habilitado',
  ])
})

test('contrato vencido u observado después del ingreso', () => {
  const contrato = { ingresoAprobado: true, apto: true, hasta: '2026-12-14', funcion: null }
  assert.deepEqual(
    cruzar([
      persona('Ana', { contrato }),
      persona('Luis', { contrato: { ...contrato, hasta: '2026-12-15', apto: false } }),
    ]).hallazgos,
    ['Ana:contrato_vencido', 'Luis:observado_en_obra'],
  )
})

test('la tolerancia es de 30 minutos a cada lado', () => {
  const reglas = (entrada: string | null, salida: string | null, fecha = '2026-12-15') =>
    cruzar([persona('Ana', { marca: marca(entrada, salida) })], { fecha }).hallazgos
  assert.deepEqual(reglas('07:30', '18:00'), [])
  assert.deepEqual(reglas('07:29', '17:30'), ['Ana:fuera_de_horario'])
  assert.deepEqual(reglas('08:00', '18:01'), ['Ana:fuera_de_horario'])
  assert.deepEqual(reglas('8:05', null), [])
  assert.deepEqual(reglas('08:00', '16:31', '2026-12-18'), ['Ana:fuera_de_horario'])
  assert.deepEqual(reglas('09:00', '13:00', '2026-12-19'), ['Ana:fuera_de_horario'])
})

test('un día acordado se mide con el horario del acuerdo', () => {
  const sabado = (entrada: string, salida: string, cambio: DiaACruzar['cambio']) =>
    cruzar([persona('Ana', { marca: marca(entrada, salida) })], { fecha: '2026-12-26', cambio }).hallazgos
  const recupera = { fecha: '2026-12-26', que: 'se_recupera', desde: '08:00', hasta: '12:00' } as const
  assert.deepEqual(sabado('07:30', '12:30', recupera), [])
  assert.deepEqual(sabado('08:00', '12:31', recupera), ['Ana:fuera_de_horario'])
  // Sin horas acordadas no hay con qué comparar.
  assert.deepEqual(sabado('08:00', '15:00', { ...recupera, desde: null, hasta: null }), [])
  const libre = { fecha: '2026-12-31', que: 'no_se_trabaja', desde: null, hasta: null } as const
  const jueves = cruzar([persona('Ana')], { fecha: '2026-12-31', cambio: libre })
  assert.deepEqual(jueves.hallazgos, ['Ana:fuera_de_horario'])
})

test('la ficha y la asistencia se comparan solo cuando están las dos', () => {
  const personas = [persona('Ana', { marca: null }), persona('Luis', { declarada: null })]
  assert.deepEqual(cruzar(personas).hallazgos, ['Ana:solo_en_ficha', 'Luis:solo_en_asistencia'])
  assert.deepEqual(cruzar(personas, { hayFicha: false }), CUADRADO)
  assert.deepEqual(cruzar(personas, { asistenciaId: null }), CUADRADO)
  assert.deepEqual(cruzar(personas, { sinLeer: ['Ana'] }).hallazgos, ['Luis:solo_en_asistencia'])
})

test('una faena que la tabla no conoce queda para el modelo', () => {
  const ana = persona('Ana', { declarada: { faena: 'Instalación de cerámica' } })
  assert.deepEqual(cruzar([ana]).pendientes, ['Ana:otra_faena'])
})
