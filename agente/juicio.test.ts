import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ResultadoDeReglas } from '../lib/reglas'
import { problemasDe, reunirHallazgos, type Fichas, type Juicio } from './juicio'

const fichas: Fichas = new Map([
  [
    'contrato',
    {
      tipo: 'contrato_trabajo',
      titulo: 'Contrato',
      datos: [
        { campo: 'plazo', valor: 'hasta el término', pagina: 2, texto: 'durará hasta el término de la obra' },
      ],
      firmas: [],
      ilegibles: [],
    },
  ],
])

const fijas: ResultadoDeReglas = {
  hallazgos: [
    {
      origen: 'codigo',
      regla: 'firmas_presentes',
      gravedad: 'no_apto',
      descripcion: 'Falta la firma del trabajador.',
      evidencias: [{ clase: 'ausencia', documentoId: 'contrato', falta: 'Firma del trabajador' }],
      arreglo: null,
    },
  ],
  pendientes: [{ regla: 'fechas_en_plazo', pregunta: '¿Es muy abierto?', evidencias: [] }],
  notas: [],
  vencimientos: [],
}

const juicio = (cambios: Partial<Juicio> = {}): Juicio => ({
  regla: 'fechas_en_plazo',
  conclusion: 'observado',
  descripcion: 'El plazo es muy abierto.',
  citas: [{ documentoId: 'contrato', pagina: 2, texto: 'hasta el término de la obra' }],
  ...cambios,
})

const problemas = (...juicios: Juicio[]) => problemasDe(juicios, fijas, fichas).length

test('acepta un juicio con una cita que está en la ficha', () => {
  assert.equal(problemas(juicio()), 0)
})

test('rechaza una cita inventada, de otra página o de otro documento', () => {
  const cita = juicio().citas[0]!
  assert.equal(problemas(juicio({ citas: [{ ...cita, texto: 'hasta diciembre' }] })), 1)
  assert.equal(problemas(juicio({ citas: [{ ...cita, pagina: 1 }] })), 1)
  assert.equal(problemas(juicio({ citas: [{ ...cita, documentoId: 'otro' }] })), 1)
})

test('rechaza un hallazgo sin cita y un pendiente sin responder', () => {
  assert.equal(problemas(juicio({ citas: [] })), 1)
  assert.equal(problemas(), 1)
})

test('el modelo no puede opinar sobre lo que ya resolvió el código', () => {
  assert.equal(problemas(juicio(), juicio({ regla: 'firmas_presentes', conclusion: 'cumple' })), 1)
})

test('los hallazgos del código entran aunque el modelo no los mencione', () => {
  const reglas = reunirHallazgos([juicio({ conclusion: 'cumple' })], fijas).map((h) => h.regla)
  assert.deepEqual(reglas, ['firmas_presentes'])
})
