import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  copiaUnTrozo,
  citaExiste,
  contieneFrase,
  cubreFaena,
  esFecha,
  estadoSegun,
  fechaEnChile,
  fechaLarga,
  formatearRut,
  normalizar,
  pareceAntecedentes,
} from './index'

test('normalizar ignora tildes, mayúsculas y espacios de más', () => {
  assert.equal(normalizar('  Lámina   de\nyeso '), 'LAMINA DE YESO')
})

test('contieneFrase compara palabras completas', () => {
  assert.ok(contieneFrase('Obra: Edificio Torre B, Santiago', 'edificio torre b'))
  assert.ok(!contieneFrase('Edificio Torre B2', 'Edificio Torre B'))
  assert.ok(!contieneFrase('Edificio Torre B', ''))
})

test('citaExiste acepta saltos de línea distintos y rechaza lo inventado', () => {
  assert.ok(citaExiste('se obliga a ejecutar\nla función de Pintor', 'ejecutar la función de pintor'))
  assert.ok(citaExiste('RUT 12.345.678-\n5, domiciliado', 'RUT 12.345.678-5'))
  assert.ok(!citaExiste('función de Pintor', 'función de Electricista'))
  assert.ok(!citaExiste('función de Pintor', '  '))
})

test('formatearRut valida el dígito y deja un solo formato', () => {
  assert.equal(formatearRut('12.345.678-5'), '12345678-5')
  assert.equal(formatearRut('123456785'), '12345678-5')
  assert.equal(formatearRut('10.000.013-k'), '10000013-K')
  assert.equal(formatearRut('12.345.678-6'), null)
  assert.equal(formatearRut('sin rut'), null)
})

test('fechaEnChile usa el día de Chile y no el de UTC', () => {
  assert.equal(fechaEnChile(new Date('2026-12-20T00:30:00Z')), '2026-12-19')
})

test('esFecha rechaza fechas que no existen', () => {
  assert.ok(esFecha('2026-12-19'))
  assert.ok(!esFecha('2026-02-30'))
  assert.ok(!esFecha('19-12-2026'))
})

test('cubreFaena usa la tabla de oficios', () => {
  const tabla = [{ nombre: 'Pintura', oficios: ['pintor', 'maestro pintor'] }]
  assert.ok(cubreFaena('Maestro Pintor', 'pintura interior', tabla))
  assert.ok(!cubreFaena('Jornalero', 'pintura interior', tabla))
})

test('estadoSegun toma el hallazgo más grave', () => {
  assert.equal(estadoSegun([]), 'apto')
  assert.equal(estadoSegun([{ gravedad: 'observado' }]), 'observado')
  assert.equal(estadoSegun([{ gravedad: 'observado' }, { gravedad: 'no_apto' }]), 'no_apto')
})

test('la fecha larga no cambia de día por la zona horaria', () => {
  assert.equal(fechaLarga('2026-12-15'), 'martes 15 de diciembre')
})

test('un texto que copia un trozo del motivo de otro', () => {
  const motivo = 'La constructora nos paga siempre con atraso de cuarenta y cinco días.'
  assert.equal(copiaUnTrozo('Pinturas Soto dice que les pagan con atraso de cuarenta y cinco dias.', motivo), true)
  assert.equal(copiaUnTrozo('Pinturas Soto no aceptó la prórroga hasta abril.', motivo), false)
  assert.equal(copiaUnTrozo('No, gracias.', 'Muy caro'), false)
  assert.equal(copiaUnTrozo('Dijo que era muy caro.', 'Muy caro'), true)
})

test('un certificado de antecedentes se reconoce por el nombre del archivo, escrito como sea', () => {
  for (const nombre of [
    'Certificado de antecedentes.pdf',
    'CertificadoAntecedentes.pdf',
    'certificado_antecedente.jpg',
    'ANTECEDENTES-PENALES.PNG',
    'Certificado de Antecedéntes 2026.webp',
    'certificado.de.antecedentes.pdf',
  ]) {
    assert.ok(pareceAntecedentes(nombre), nombre)
  }
  for (const nombre of ['Contrato de trabajo.pdf', 'IMG_001.jpg', 'Reglamento interno.pdf', '']) {
    assert.ok(!pareceAntecedentes(nombre), nombre)
  }
})
