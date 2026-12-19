import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DatosPersonales, datosDeMas, reglaDeDatos, tablaPara } from './datos-personales'

const { datos } = DatosPersonales.parse(JSON.parse(readFileSync('contenido/legal/datos-personales.json', 'utf8')))
const claves = (texto: string, opciones?: { hayDeuda?: boolean }) => datosDeMas(texto, datos, opciones).map((d) => d.clave)

test('lo que la constructora necesita pasa', () => {
  for (const texto of [
    'Rosa Muñoz, RUT 9.123.456-7, pintora de Pinturas Soto, marcó a las 08:02 sin ingreso aprobado.',
    'El examen de altura de Bastián Sepúlveda venció el 18 de diciembre.',
    'Está autorizado para trabajar hasta el 30 de junio de 2027.',
    'Tiene 3 días trabajados sin cotizar. Falta la planilla de la AFP.',
    'Ausencia justificada, del 3 al 10 de diciembre.',
    'Accidente de Diego Contreras en el piso 6, el miércoles 9 en la tarde.',
    'Retener $1.200.000 del estado de pago. El contrato no dice el sueldo.',
    'Un certificado de antecedentes no es un documento de ingreso.',
    'No cumple la edad mínima para la faena.',
    'El RUT 12345678-9 y el 91234567-8 no están en el F30-1. Total: $912345678.',
  ]) assert.deepEqual(claves(texto), [], texto)
})

test('lo que no le corresponde se detecta', () => {
  assert.deepEqual(claves('Llame a Rosa al +56 9 8765 4321.'), ['contacto'])
  assert.deepEqual(claves('Su teléfono es 987654321'), ['contacto'])
  assert.deepEqual(claves('Su correo es rosa@ejemplo.cl'), ['contacto'])
  assert.deepEqual(claves('La licencia es por diagnóstico de lumbago.'), ['salud'])
  assert.deepEqual(claves('Su situación migratoria está en trámite.'), ['origen_y_familia'])
  assert.deepEqual(claves('Tiene 17 años.'), ['origen_y_familia'])
  assert.deepEqual(claves('Es delegada del sindicato.'), ['afiliacion_y_descuentos'])
  assert.deepEqual(claves('Páguele en su cuenta vista.'), ['cuenta_bancaria'])
})

test('el sueldo y la AFP de una persona solo van cuando hay una deuda que pagar', () => {
  const texto = 'Cotiza en AFP Habitat y su sueldo es de $600.000.'
  assert.deepEqual(claves(texto), ['sueldo', 'prevision'])
  assert.deepEqual(claves(texto, { hayDeuda: true }), [])
  assert.deepEqual(claves('Páguele en su cuenta corriente.', { hayDeuda: true }), ['cuenta_bancaria'])
})

test('el modelo recibe la misma tabla que hace cumplir el código', () => {
  const regla = reglaDeDatos(datos)
  for (const d of datos) assert.ok(regla.includes(d.nombre), d.nombre)
})

test('las claves no se repiten y cada dato tiene su fundamento', () => {
  assert.equal(new Set(datos.map((d) => d.clave)).size, datos.length)
  for (const d of datos) assert.ok(d.fundamento.length > 20, d.clave)
})

test('cada puesto recibe solo lo de su función', () => {
  const de = (puesto: Parameters<typeof tablaPara>[0]) =>
    tablaPara(puesto, datos).filter((d) => d.mandante !== 'no').map((d) => d.clave)
  assert.deepEqual(de('portero'), ['identidad'])
  assert.ok(de('administrador_obra').includes('sueldo'))
  assert.ok(!de('administrativo_obra').includes('sueldo'))
  assert.ok(de('administrativo_obra').includes('examen_de_altura'))
})
