import assert from 'node:assert/strict'
import { test } from 'node:test'
import { maquetaDelContrato, porCompletar, type DatosDelContrato } from './contrato-de-trabajo'
import { avisoDeEspera, avisoPorAprobar, enHorario, esperaDelIngreso, ESPERAS, vencioLaEspera } from './ingreso'

const t = (hora: string) => new Date(`2026-12-${hora}:00Z`)
const solicitud = (estado: 'invitada' | 'enviada' | 'aceptada' | 'rechazada') => ({ estado, creadaEn: t('10T12:00'), enviadaEn: t('11T12:00') })

test('cada espera se cuenta desde que empezó', () => {
  const sin = { borrador: null, hayContrato: false }
  assert.deepEqual(esperaDelIngreso({ ...sin, solicitud: solicitud('invitada') }), { espera: 'enlace_sin_completar', desde: t('10T12:00') })
  assert.deepEqual(esperaDelIngreso({ ...sin, solicitud: solicitud('enviada') }), { espera: 'solicitud_sin_responder', desde: t('11T12:00') })
  assert.equal(esperaDelIngreso({ ...sin, solicitud: solicitud('aceptada') }), null)
  const borrador = { creadoEn: t('12T12:00'), enviadoAFirmaEn: null }
  assert.equal(esperaDelIngreso({ solicitud: solicitud('aceptada'), borrador, hayContrato: false })?.espera, 'contrato_sin_enviar')
  const enviado = { ...borrador, enviadoAFirmaEn: t('13T12:00') }
  assert.deepEqual(esperaDelIngreso({ solicitud: solicitud('aceptada'), borrador: enviado, hayContrato: false }), { espera: 'contrato_sin_firmar', desde: t('13T12:00') })
})

test('a quien se rechazó o ya tiene contrato no se le insiste', () => {
  const borrador = { creadoEn: t('12T12:00'), enviadoAFirmaEn: null }
  assert.equal(esperaDelIngreso({ solicitud: solicitud('rechazada'), borrador, hayContrato: false }), null)
  assert.equal(esperaDelIngreso({ solicitud: solicitud('aceptada'), borrador, hayContrato: true }), null)
})

test('se avisa a las 24 horas y nunca de noche', () => {
  assert.equal(vencioLaEspera(t('10T12:00'), t('11T11:59')), false)
  assert.equal(vencioLaEspera(t('10T12:00'), t('11T12:00')), true)
  assert.deepEqual([7, 8, 19, 20].map(enHorario), [false, true, true, false])
})

test('los avisos no afirman nada legal ni apuran la firma electrónica', () => {
  for (const espera of ESPERAS) for (const enPapel of [true, false]) {
    const { asunto, texto } = avisoDeEspera(espera, 'Carlos Fuentes', 'lunes 14 de diciembre', enPapel)
    assert.match(asunto, /Carlos Fuentes/)
    assert.doesNotMatch(texto, /legal|obligad|multa|retenci/i)
  }
  const { texto, asunto } = avisoPorAprobar([{ nombre: 'Ana', contratista: 'Soto' }, { nombre: 'Luis', contratista: 'Soto' }], 'Torre B', true)
  assert.match(asunto, /^Sigue pendiente: 2 personas esperan/)
  assert.match(texto, /- Ana \(Soto\)\n- Luis \(Soto\)/)
})

const datos: DatosDelContrato = {
  empresa: { razonSocial: 'Pinturas Soto Limitada', rut: '77.153.294-2' },
  trabajador: { nombre: 'Carlos Fuentes', rut: '12.345.678-5' },
  obra: { nombre: 'Edificio Torre B', direccion: 'Avenida Los Canelos 1450', mandante: 'Constructora Andes SpA' },
  faena: 'pintura interior y exterior',
  terminoMarco: '2027-04-30',
  horarioObra: 'lunes a jueves de 8:00 a 17:30 horas',
  cargo: null,
  sueldo: null,
  jornada: null,
}

test('el contrato trae lo que consta y deja en blanco lo que pone el empleador', () => {
  const texto = maquetaDelContrato(datos)
  for (const consta of ['Carlos Fuentes, RUT 12.345.678-5', 'Pinturas Soto Limitada, RUT 77.153.294-2', 'Edificio Torre B, ubicada en Avenida Los Canelos 1450', 'termina el 30 de abril de 2027'])
    assert.ok(texto.includes(consta), consta)
  assert.match(texto, /se desempeña como _{3,}, en la faena de pintura/)
  assert.match(texto, /jornada de trabajo es _{3,}\./)
  assert.match(texto, /mensual es de \$_{3,}/)
  assert.doesNotMatch(texto, /AFP|Fonasa|isapre|nacionalidad|nacimiento|cuenta/i)
})

test('lo que ya puso el contratista no se le vuelve a pedir', () => {
  const texto = maquetaDelContrato({ ...datos, cargo: 'maestro pintor', sueldo: 780000, jornada: 'de lunes a jueves de 8:00 a 17:30 horas' })
  assert.match(texto, /como maestro pintor/)
  assert.match(texto, /\$780\.000/)
  assert.deepEqual(porCompletar(datos).slice(0, 3), ['el cargo', 'el sueldo y su día de pago', 'la jornada'])
  assert.deepEqual(porCompletar({ ...datos, cargo: 'a', sueldo: 1, jornada: 'b' })[0], 'el día de pago')
})
