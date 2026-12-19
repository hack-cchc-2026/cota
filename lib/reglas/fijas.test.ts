import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  Hallazgo,
  type CampoDeMarco,
  type CampoDeTrabajador,
  type FichaTrabajador,
} from '../tipos'
import { aplicarReglasFijas, type Entrada, type Leido } from './index'

const enDatos = <C extends string>(valores: Partial<Record<C, string>>) =>
  (Object.entries(valores) as [C, string][]).map(([campo, valor]) => ({
    campo,
    valor,
    pagina: 1,
    texto: valor,
  }))

const contratoBase: Partial<Record<CampoDeTrabajador, string>> = {
  trabajador_rut: '12.345.678-5',
  funcion: 'Pintor',
  lugar: 'Edificio Torre B, Santiago',
  fecha_inicio: '2027-01-04',
  fecha_termino: '2027-03-31',
}

function leido(
  documentoId: string,
  valores: Partial<Record<CampoDeTrabajador, string>>,
  firman: ('trabajador' | 'empleador')[] = ['trabajador', 'empleador'],
): Leido<FichaTrabajador> {
  return {
    documentoId,
    ficha: {
      tipo: 'contrato_trabajo',
      titulo: 'Contrato de trabajo',
      datos: enDatos(valores),
      firmas: firman.map((quien) => ({ quien, presente: true, pagina: 2 })),
      ilegibles: [],
    },
  }
}

function revisar(cambios: Partial<Entrada> = {}) {
  const resultado = aplicarReglasFijas({
    marco: {
      documentoId: 'marco',
      ficha: {
        tipo: 'contrato_marco',
        titulo: 'Contrato de obra',
        datos: enDatos<CampoDeMarco>({
          obra: 'Edificio Torre B',
          faena: 'Pintura',
          fecha_inicio: '2027-01-01',
          fecha_termino: '2027-04-30',
        }),
        condiciones: [],
        firmas: [],
        ilegibles: [],
      },
    },
    contrato: leido('contrato', contratoBase),
    anexos: [],
    faenas: [{ nombre: 'Pintura', oficios: ['pintor'] }],
    papelesExigidos: [],
    papelesPresentes: [],
    ...cambios,
  })
  resultado.hallazgos.forEach((h) => Hallazgo.parse(h))
  return {
    hallazgos: resultado.hallazgos.map((h) => h.regla),
    pendientes: resultado.pendientes.map((p) => p.regla),
  }
}

const con = (cambios: Partial<Record<CampoDeTrabajador, string>>) =>
  leido('contrato', { ...contratoBase, ...cambios })

const sin = (campo: CampoDeTrabajador) => {
  const { [campo]: _, ...resto } = contratoBase
  return resto
}

test('un contrato correcto no deja nada', () => {
  assert.deepEqual(revisar(), { hallazgos: [], pendientes: [] })
})

test('RUT inválido', () => {
  assert.deepEqual(revisar({ contrato: con({ trabajador_rut: '12.345.678-6' }) }).hallazgos, [
    'rut_valido',
  ])
})

test('término posterior al contrato marco', () => {
  assert.deepEqual(revisar({ contrato: con({ fecha_termino: '2027-06-30' }) }).hallazgos, [
    'fechas_en_plazo',
  ])
})

test('«hasta el término de la obra» queda para el modelo', () => {
  const contrato = leido('contrato', {
    ...sin('fecha_termino'),
    plazo: 'hasta el término de la obra',
  })
  assert.deepEqual(revisar({ contrato }), { hallazgos: [], pendientes: ['fechas_en_plazo'] })
})

test('un contrato indefinido no necesita fecha de término', () => {
  const contrato = leido('contrato', { ...sin('fecha_termino'), plazo: 'Indefinido' })
  assert.deepEqual(revisar({ contrato }), { hallazgos: [], pendientes: [] })
})

test('una función que la tabla no conoce queda para el modelo', () => {
  assert.deepEqual(revisar({ contrato: con({ funcion: 'Jornalero' }) }), {
    hallazgos: [],
    pendientes: ['funcion_cubre_faena'],
  })
})

test('otra obra: se observa, salvo que haya un anexo de traslado firmado', () => {
  const contrato = con({ lugar: 'Condominio Los Robles' })
  const anexo = { lugar: 'Edificio Torre B' }
  assert.deepEqual(revisar({ contrato }).hallazgos, ['lugar_es_la_obra'])
  assert.deepEqual(revisar({ contrato, anexos: [leido('anexo', anexo)] }).hallazgos, [])
  assert.deepEqual(
    revisar({ contrato, anexos: [leido('anexo', anexo, ['empleador'])] }).hallazgos,
    ['lugar_es_la_obra'],
  )
})

test('el nombre de la obra a medias queda para el modelo', () => {
  assert.deepEqual(revisar({ contrato: con({ lugar: 'Torre B' }) }), {
    hallazgos: [],
    pendientes: ['lugar_es_la_obra'],
  })
})

test('falta la firma del trabajador', () => {
  assert.deepEqual(
    revisar({ contrato: leido('contrato', contratoBase, ['empleador']) }).hallazgos,
    ['firmas_presentes'],
  )
})

test('papeles faltantes, sin distinguir tildes', () => {
  assert.deepEqual(
    revisar({
      papelesExigidos: ['Cédula de identidad', 'Certificado de AFP'],
      papelesPresentes: ['cedula de identidad'],
    }).hallazgos,
    ['legajo_completo'],
  )
})

test('un hallazgo del modelo no puede apoyarse en una ausencia', () => {
  const hallazgo = {
    origen: 'modelo',
    regla: 'funcion_cubre_faena',
    gravedad: 'no_apto',
    descripcion: 'La función no cubre la faena.',
    evidencias: [{ clase: 'ausencia', documentoId: null, falta: 'algo' }],
    arreglo: null,
  }
  assert.ok(!Hallazgo.safeParse(hallazgo).success)
})
