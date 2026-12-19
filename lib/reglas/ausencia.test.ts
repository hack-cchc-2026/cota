import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  avisarAcuerdo,
  avisarAusenciaJustificada,
  avisarQueVino,
  CLASES_DE_AUSENCIA,
  diaDeRegreso,
  hastaCuandoFalta,
  hastaSuContrato,
  estadoDeAusencia,
  maquetaDeAusencia,
  noVolvio,
  preguntarPorElRegreso,
  recordarFirma,
  recordarRegreso,
  revisarAusencia,
  tocaRecordarFirma,
  traeDatoDeSalud,
  ultimoDiaDeTrabajo,
  type DatosDeAusencia,
} from './ausencia'
import { leerHorario } from './jornada'
import { situacionesDelParte } from './parte'

// El 14 de diciembre de 2026 es lunes.
const calendario = { horario: leerHorario('lunes a viernes de 8:00 a 18:00 horas'), hasta: '2027-04-30' }
const permiso: DatosDeAusencia = {
  clase: 'permiso',
  desde: '2026-12-21',
  hasta: '2026-12-21',
  conGoce: false,
  motivo: 'Trámite personal',
  detalle: 'Tiene que renovar su carnet en la mañana',
  folio: '',
}
const con = { hoy: '2026-12-17', nombre: 'Carlos Fuentes', calendario, marcados: [], otras: [] }
const revisar = (cambio: Partial<DatosDeAusencia>, resto: Partial<typeof con> = {}) =>
  revisarAusencia({ ...permiso, ...cambio }, { ...con, ...resto })

test('un permiso completo se puede redactar', () => {
  assert.deepEqual(revisar({}), { falta: [], ojo: [] })
})

test('antes de redactar pide lo que falta', () => {
  assert.match(revisar({ desde: '' }).falta.join(), /desde y hasta/)
  assert.match(revisar({ hasta: '2026-12-18' }).falta.join(), /anterior a la de inicio/)
  assert.match(revisar({ conGoce: null }).falta.join(), /lo decides tú/)
  assert.match(revisar({ detalle: 'no sé' }).falta.join(), /en una frase/)
  assert.match(revisar({ clase: 'licencia' }).falta.join(), /folio/)
  assert.match(revisar({ clase: 'falta' }).falta.join(), /cuando ya pasó/)
  assert.match(revisar({ desde: '2026-12-19', hasta: '2026-12-20' }).falta.join(), /no trabaja/)
  assert.match(revisar({ detalle: 'Tuvo un accidente camino a la obra' }).falta.join(), /mutual/)
  const choque = revisarAusencia(permiso, { ...con, otras: [{ clase: 'vacaciones', desde: '2026-12-21', hasta: '2026-12-24' }] })
  assert.match(choque.falta.join(), /ya tiene vacaciones/)
})

test('no deja guardar un dato de salud', () => {
  for (const texto of ['tiene depresión', 'lo operaron de una hernia', 'COVID', 'embarazo de alto riesgo', 'control psiquiátrico']) {
    assert.equal(traeDatoDeSalud(texto), true, texto)
  }
  for (const texto of ['hora médica a las 10', 'se enfrenta a un trámite', 'acompañar a su hija', 'curso para operar grúa']) {
    assert.equal(traeDatoDeSalud(texto), false, texto)
  }
  assert.match(revisar({ motivo: 'Hora médica', detalle: 'Control por su lumbago de siempre' }).falta.join(), /detalle de salud/)
})

test('lo raro lo avisa sin frenar', () => {
  const vino = revisarAusencia({ ...permiso, desde: '2026-12-15', hasta: '2026-12-16' }, { ...con, marcados: ['2026-12-15'] })
  assert.deepEqual(vino.falta, [])
  assert.match(vino.ojo.join(), /marcó asistencia el martes 15/)
  assert.match(revisar({ clase: 'vacaciones', hasta: '2026-12-31' }).ojo.join(), /Cuento 8 días .*No llevo el saldo/)
  const ley = revisar({ motivo: 'Fallecimiento de un familiar', detalle: 'Falleció su padre el domingo' }).ojo.join()
  assert.match(ley, /puede dar días pagados.*abogado/)
})

test('el comprobante lleva las palabras de la persona y no inventa', () => {
  const partes = { empresa: { razonSocial: 'Pinturas Soto SpA', rut: '76543210-3' }, trabajador: { nombre: 'Carlos Fuentes', rut: '12345678-5' }, obra: 'Edificio Torre B' }
  const texto = maquetaDeAusencia(permiso, partes, calendario)
  for (const parte of ['COMPROBANTE DE PERMISO', 'Pinturas Soto SpA', '12345678-5', '«Tiene que renovar su carnet en la mañana»', 'sin goce de sueldo', 'Regreso: el martes 22', 'Es 1 día de trabajo']) assert.ok(texto.includes(parte), parte)
  const licencia = maquetaDeAusencia({ ...permiso, clase: 'licencia', motivo: '', detalle: '', conGoce: null, folio: '3-12345678' }, partes, calendario)
  assert.ok(licencia.includes('3-12345678') && !licencia.includes('Motivo') && !licencia.includes('Pago'))
})

test('el regreso salta fines de semana y feriados', () => {
  assert.equal(diaDeRegreso('2026-12-24', calendario), '2026-12-28')
  assert.equal(ultimoDiaDeTrabajo({ desde: '2026-12-21', hasta: '2026-12-27' }, calendario), '2026-12-24')
  assert.equal(diaDeRegreso('2027-04-30', calendario), null)
})

test('si una ausencia sigue pegada a otra, el regreso es después de la última', () => {
  const vacaciones = { desde: '2026-12-14', hasta: '2026-12-18' }
  const licencia = { desde: '2026-12-21', hasta: '2026-12-23' }
  assert.equal(hastaCuandoFalta(vacaciones, [licencia, { desde: '2026-12-24', hasta: '2026-12-24' }], calendario), '2026-12-24')
  // Con un día de trabajo entremedio, vuelve ese día.
  assert.equal(hastaCuandoFalta(vacaciones, [{ desde: '2026-12-22', hasta: '2026-12-23' }], calendario), '2026-12-18')
  assert.equal(hastaCuandoFalta(vacaciones, [vacaciones], calendario), '2026-12-18')
})

test('si su contrato termina durante la ausencia, no hay regreso y se avisa al registrarla', () => {
  assert.equal(diaDeRegreso('2026-12-22', hastaSuContrato(calendario, '2026-12-22')), null)
  assert.equal(diaDeRegreso('2026-12-22', hastaSuContrato(calendario, '2028-01-01')), '2026-12-23')
  assert.equal(diaDeRegreso('2026-12-22', hastaSuContrato(calendario, null)), '2026-12-23')
  const ojo = (contratoHasta: string | null) => revisarAusencia({ ...permiso, desde: '2026-12-21', hasta: '2026-12-22' }, { ...con, contratoHasta }).ojo.join()
  assert.match(ojo('2026-12-21'), /contrato de trabajo termina el .*antes de que termine.*anexo/)
  assert.match(ojo('2026-12-22'), /el mismo día que esta ausencia/)
  assert.doesNotMatch(ojo('2026-12-31'), /contrato de trabajo/)
})

test('si la persona reclamó que ese día trabajó, la constructora se entera y el motivo sigue aparte', () => {
  const a = { nombre: 'Carlos Fuentes', clase: 'licencia' as const, desde: '2026-12-14', hasta: '2026-12-16' }
  const { asunto, texto } = avisarAusenciaJustificada(a, 'Pinturas Soto SpA', null, ['2026-12-15'])
  assert.match(texto, /reclamó que trabajó el martes 15/)
  assert.doesNotMatch(`${asunto} ${texto}`, /licencia|No tiene que hacer nada/)
})

test('en qué está y cuándo se recuerda', () => {
  const base = { enviada: false, firmoElTrabajador: false, registrada: false, objetada: false }
  assert.equal(estadoDeAusencia(base), 'por_enviar')
  assert.equal(estadoDeAusencia({ ...base, enviada: true }), 'por_firmar')
  assert.equal(estadoDeAusencia({ ...base, enviada: true, objetada: true }), 'objetada')
  assert.equal(estadoDeAusencia({ ...base, enviada: true, objetada: true, firmoElTrabajador: true }), 'lista')
  assert.equal(estadoDeAusencia({ ...base, registrada: true }), 'lista')
  const a = { estado: 'por_firmar' as const, desde: '2026-12-21', esperaDesde: new Date('2026-12-15T12:00:00Z') }
  const toca = (cambio: object, ahora: string, hoy: string) => tocaRecordarFirma({ ...a, ...cambio }, new Date(ahora), hoy)
  assert.equal(toca({}, '2026-12-16T11:00:00Z', '2026-12-16'), false)
  assert.equal(toca({}, '2026-12-16T12:00:00Z', '2026-12-16'), true)
  assert.equal(toca({ desde: '2026-12-16' }, '2026-12-15T14:00:00Z', '2026-12-15'), true)
  assert.equal(toca({ estado: 'lista' }, '2026-12-20T12:00:00Z', '2026-12-20'), false)
})

test('solo pregunta por el regreso si llegó la asistencia y no vino', () => {
  const dia = { hoy: '2026-12-22', calendario, llegoLaAsistencia: true, vino: false, otraAusencia: false }
  assert.equal(noVolvio(permiso, dia), true)
  assert.equal(noVolvio(permiso, { ...dia, llegoLaAsistencia: false }), false)
  assert.equal(noVolvio(permiso, { ...dia, vino: true }), false)
  assert.equal(noVolvio(permiso, { ...dia, otraAusencia: true }), false)
  assert.equal(noVolvio(permiso, { ...dia, hoy: '2026-12-23' }), false)
})

test('los días justificados no cuentan como ausencia en el parte', () => {
  const trabajador = { asignacionId: 'a', nombre: 'Carlos', contrato: null, papeles: [], diasMarcados: ['2026-12-11'] }
  const parte = (diasJustificados: string[]) =>
    situacionesDelParte({ hoy: '2026-12-17', marco: { termino: null }, trabajadores: [{ ...trabajador, diasJustificados }], diasConAsistencia: ['2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16'] })
  assert.equal(parte([]).length, 1)
  assert.equal(parte(['2026-12-14', '2026-12-15']).length, 0)
  assert.deepEqual(parte(['2026-12-14']).map((s) => s.tipo === 'ausencias_repetidas' && s.dias), [['2026-12-15', '2026-12-16']])
})

test('a la constructora nunca le llega la clase ni el motivo', () => {
  for (const clase of CLASES_DE_AUSENCIA) {
    const a = { nombre: 'Carlos Fuentes', clase, desde: '2026-12-21', hasta: '2026-12-22' }
    const { asunto, texto } = avisarAusenciaJustificada(a, 'Pinturas Soto SpA', '2026-12-23')
    assert.doesNotMatch(`${asunto} ${texto}`, /permiso|vacaciones|licencia|médic/i)
  }
})

test('ningún mensaje autoriza, ni acusa de abandono, ni dice que algo es legal', () => {
  const textos = CLASES_DE_AUSENCIA.flatMap((clase) => {
    const a = { nombre: 'Carlos Fuentes', clase, desde: '2026-12-21', hasta: '2026-12-22' }
    const firma = (['por_enviar', 'por_firmar', 'objetada'] as const).flatMap((estado) => Object.values(recordarFirma({ ...a, estado }, '2026-12-21')))
    return [...firma, ...Object.values(recordarRegreso(a, '2026-12-23')), avisarAcuerdo(a), preguntarPorElRegreso(a), avisarQueVino(a, '2026-12-21'), avisarQueVino(a, '2026-12-21', false)]
  }).flatMap((m) => (m ? [m.asunto, m.texto] : []))
  for (const texto of textos) {
    assert.ok(texto.length > 0)
    assert.doesNotMatch(texto, /aprobad|autoriz|es legal|\bIA\b|inteligencia artificial/i)
  }
})
