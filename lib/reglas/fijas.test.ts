import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  Hallazgo,
  type CampoDeMarco,
  type CampoDeTrabajador,
  type FichaTrabajador,
} from '../tipos'
import { aplicarReglasFijas, PAPELES_EXIGIDOS, type Entrada, type Leido } from './index'

type Datos = Partial<Record<CampoDeTrabajador, string>>

const enDatos = <C extends string>(valores: Partial<Record<C, string>>) =>
  (Object.entries(valores) as [C, string][]).map(([campo, valor]) => ({
    campo,
    valor,
    pagina: 1,
    texto: valor,
  }))

const contratoBase: Datos = {
  empleador_rut: '77.153.294-2',
  trabajador_rut: '12.345.678-5',
  funcion: 'Pintor',
  lugar: 'Edificio Torre B, Santiago',
  fecha_inicio: '2027-01-04',
  fecha_termino: '2027-03-31',
  remuneracion: '780000',
  forma_pago: 'por mes vencido, mediante transferencia',
  jornada: 'lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas, con una hora de colación',
}

function leido(
  documentoId: string,
  valores: Datos,
  firman: ('trabajador' | 'empleador')[] = ['trabajador', 'empleador'],
): Leido<FichaTrabajador> {
  return {
    documentoId,
    ficha: {
      tipo: documentoId === 'contrato' ? 'contrato_trabajo' : 'anexo',
      titulo: documentoId,
      datos: enDatos(valores),
      firmas: firman.map((quien) => ({ quien, presente: true, pagina: 2 })),
      ilegibles: [],
    },
  }
}

const papeles = PAPELES_EXIGIDOS.map(({ nombre }) => ({ documentoId: nombre, nombre, firmado: true }))

function revisar(cambios: Partial<Entrada> = {}) {
  const { hallazgos, pendientes, notas } = aplicarReglasFijas({
    marco: {
      documentoId: 'marco',
      ficha: {
        tipo: 'contrato_marco',
        titulo: 'Contrato de obra',
        datos: enDatos<CampoDeMarco>({
          contratista_rut: '77153294-2',
          obra: 'Edificio Torre B',
          faena: 'Pintura',
          horario_obra: 'de lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas',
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
    otros: [],
    papeles,
    faenas: [{ nombre: 'Pintura', oficios: ['pintor'] }],
    hoy: '2026-12-19',
    ...cambios,
  })
  hallazgos.forEach((h) => Hallazgo.parse(h))
  return {
    hallazgos: hallazgos.map((h) => `${h.regla}:${h.gravedad}`),
    pendientes: pendientes.map((p) => p.regla),
    notas: notas.length,
  }
}

const con = (cambios: Datos) => leido('contrato', { ...contratoBase, ...cambios })

const sin = (campo: CampoDeTrabajador): Datos => {
  const { [campo]: _, ...resto } = contratoBase
  return resto
}

const LIMPIO = { hallazgos: [], pendientes: [], notas: 0 }

test('un contrato correcto no deja nada', () => {
  assert.deepEqual(revisar(), LIMPIO)
})

test('sin contrato no hay nada que cruzar', () => {
  assert.deepEqual(revisar({ contrato: null }).hallazgos, ['tiene_contrato:no_apto'])
})

test('RUT inválido', () => {
  assert.deepEqual(revisar({ contrato: con({ trabajador_rut: '12.345.678-6' }) }).hallazgos, [
    'rut_valido:observado',
  ])
})

test('un papel de otro trabajador', () => {
  const otros = [leido('papel', { trabajador_rut: '11.111.111-1' })]
  assert.deepEqual(revisar({ otros }).hallazgos, ['mismo_trabajador:observado'])
})

test('el empleador tiene que ser el contratista', () => {
  assert.deepEqual(revisar({ contrato: con({ empleador_rut: '76.412.835-4' }) }).hallazgos, [
    'empleador_es_contratista:no_apto',
  ])
})

test('empieza antes que el contrato marco', () => {
  assert.deepEqual(revisar({ contrato: con({ fecha_inicio: '2026-12-01' }) }).hallazgos, [
    'fechas_en_plazo:observado',
  ])
})

test('termina después que el contrato marco: cumple, con una nota', () => {
  assert.deepEqual(revisar({ contrato: con({ fecha_termino: '2027-06-30' }) }), {
    ...LIMPIO,
    notas: 1,
  })
})

test('«hasta el término de la obra» cumple si nombra esta obra', () => {
  const plazo = 'hasta el término de la obra'
  assert.deepEqual(
    revisar({ contrato: leido('contrato', { ...sin('fecha_termino'), plazo }) }),
    LIMPIO,
  )
  const sinObra = { ...sin('fecha_termino'), plazo, lugar: 'la obra que el Empleador le indique' }
  assert.deepEqual(revisar({ contrato: leido('contrato', sinObra) }).pendientes, [
    'lugar_es_la_obra',
  ])
})

test('un contrato que no dice cuánto dura', () => {
  assert.deepEqual(revisar({ contrato: leido('contrato', sin('fecha_termino')) }).hallazgos, [
    'contrato_completo:observado',
  ])
})

test('un contrato indefinido no necesita fecha de término', () => {
  const contrato = leido('contrato', { ...sin('fecha_termino'), plazo: 'Duración indefinida' })
  assert.deepEqual(revisar({ contrato }), LIMPIO)
})

test('una función que la tabla no conoce queda para el modelo', () => {
  assert.deepEqual(revisar({ contrato: con({ funcion: 'Jornal' }) }).pendientes, [
    'funcion_cubre_faena',
  ])
})

test('viene de otra obra: el lugar y las fechas se miran en el anexo firmado', () => {
  const contrato = con({
    lugar: 'Edificio Parque Sur',
    fecha_inicio: '2023-03-13',
    fecha_termino: '2027-04-30',
  })
  const traslado = { lugar: 'Edificio Torre B', fecha_inicio: '2027-01-04' }
  assert.deepEqual(revisar({ contrato, anexos: [leido('anexo', traslado)] }), LIMPIO)

  const sinFirma = revisar({ contrato, anexos: [leido('anexo', traslado, ['empleador'])] })
  assert.deepEqual(sinFirma.pendientes, ['lugar_es_la_obra'])
  assert.deepEqual(sinFirma.hallazgos, ['fechas_en_plazo:observado'])
})

test('sueldo bajo el mínimo, y corregido por un anexo firmado', () => {
  const contrato = con({ remuneracion: '300000' })
  assert.deepEqual(revisar({ contrato }).pendientes, ['sueldo_minimo'])
  assert.deepEqual(
    revisar({ contrato, anexos: [leido('anexo', { remuneracion: '600000' })] }),
    LIMPIO,
  )
})

test('jornada fuera del horario de la obra o sobre el máximo', () => {
  const pendientesCon = (jornada: string) => revisar({ contrato: con({ jornada }) }).pendientes
  for (const jornada of [
    'lunes a viernes de 8:00 a 16:00 horas y sábado de 9:00 a 18:00 horas',
    'lunes a viernes de 8:00 a 18:00 horas',
    'lunes a jueves de 8:00 a 13:00 y de 14:00 a 20:00 horas',
    'lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas',
    'la que fije el Empleador',
  ]) {
    assert.deepEqual(pendientesCon(jornada), ['jornada_en_horario'], jornada)
  }
})

test('falta la firma del trabajador', () => {
  assert.deepEqual(
    revisar({ contrato: leido('contrato', contratoBase, ['empleador']) }).hallazgos,
    ['firmas_presentes:no_apto'],
  )
})

test('un papel que falta o que no está firmado', () => {
  assert.deepEqual(revisar({ papeles: papeles.slice(1) }).hallazgos, ['legajo_completo:observado'])
  const sinFirma = papeles.map((p, i) => (i === 0 ? { ...p, firmado: false } : p))
  assert.deepEqual(revisar({ papeles: sinFirma }).hallazgos, ['legajo_completo:observado'])
  const ilegible = papeles.map((p, i) => (i === 0 ? { ...p, firmado: null } : p))
  assert.deepEqual(revisar({ papeles: ilegible }).hallazgos, ['legajo_completo:observado'])
})

const acreditado = (
  tipo: 'examen_altura' | 'permiso_trabajo',
  hasta: string,
  favorable: 'si' | 'no' | 'no_dice' = 'si',
): Leido<FichaTrabajador> => {
  const { documentoId, ficha } = leido(`${tipo}-${hasta}`, {})
  return {
    documentoId,
    ficha: { ...ficha, tipo: 'papel_legajo', acredita: { tipo, favorable, hasta, pagina: 1, texto: hasta } },
  }
}

test('una faena en altura exige el examen vigente', () => {
  const contrato = con({ funcion: 'Pintor de fachadas' })
  const no = { ...LIMPIO, hallazgos: ['examen_altura:no_apto'] }
  assert.deepEqual(revisar({ contrato }), no)
  const con_ = (...otros: Leido<FichaTrabajador>[]) => revisar({ contrato, otros })
  assert.deepEqual(con_(acreditado('examen_altura', '2027-06-30')), { ...LIMPIO, notas: 1 })
  assert.deepEqual(con_(acreditado('examen_altura', '2027-01-03')), no)
  assert.deepEqual(con_(acreditado('examen_altura', '')), no)
  assert.deepEqual(con_(acreditado('examen_altura', '2027-06-30', 'no')), no)
  assert.deepEqual(con_(acreditado('permiso_trabajo', '2027-06-30')), no)
  const renovado = [acreditado('examen_altura', '2026-06-30'), acreditado('examen_altura', '2027-06-30')]
  assert.deepEqual(con_(...renovado), { ...LIMPIO, notas: 1 })
  assert.deepEqual(revisar({ contrato, otros: [renovado[1]!], hoy: '2027-08-01' }), no)
})

test('un examen de altura vencido deja observado aunque la función no sea en altura', () => {
  const contrato = con({ funcion: 'Pintor de interiores' })
  assert.deepEqual(revisar({ contrato, otros: [acreditado('examen_altura', '2026-11-30')] }).hallazgos, ['examen_altura:observado'])
  assert.deepEqual(revisar({ contrato, otros: [acreditado('examen_altura', '2027-06-30')] }), LIMPIO)
})

test('el permiso se pide solo a quien lo necesita', () => {
  const base = con({})
  const contrato = { ...base, ficha: { ...base.ficha, exigePermiso: true } }
  assert.deepEqual(revisar({ contrato }).hallazgos, ['permiso_trabajo:no_apto'])
  const otros = [acreditado('permiso_trabajo', '2027-03-31')]
  assert.deepEqual(revisar({ contrato, otros }), { ...LIMPIO, notas: 1 })
})

test('un menor de edad no es apto y no tiene arreglo', () => {
  const base = con({})
  const contrato = { ...base, ficha: { ...base.ficha, cumpleEdadMinima: false } }
  assert.deepEqual(revisar({ contrato }).hallazgos, ['edad_minima:no_apto'])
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
