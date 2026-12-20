import assert from 'node:assert/strict'
import test from 'node:test'
import { citaExiste } from '../lib/reglas'
import { leerAnexoPropio } from './anexo-firmado'

const MARIO = { nombre: 'Mario Rojas Catalán', rut: '19.457.632-3' }
const OBRA = 'Edificio Torre B'
const anexo = (lugar: string) => `Pinturas Soto Limitada, RUT 77.153.294-2, y Mario Rojas Catalán, cédula de identidad 19.457.632-3, acuerdan:\n\nPrimero: Lugar de trabajo. ${lugar}\n\nSegundo: Función. Se mantiene.`
const leer = (texto: string, persona = MARIO) => leerAnexoPropio('Anexo', texto, persona, OBRA)

test('lee la obra y desde cuándo rige, con citas que están en el texto', () => {
  const texto = anexo('Desde el 21 de diciembre de 2026 trabaja en la obra Edificio Torre B.')
  const ficha = leer(texto)
  assert.equal(ficha?.datos.find((d) => d.campo === 'fecha_inicio')?.valor, '2026-12-21')
  assert.ok(ficha?.datos.every((d) => citaExiste(texto, d.texto)))
})

test('no adivina: otra obra, otra persona o sin fecha clara lo deja a la revisión de siempre', () => {
  assert.equal(leer(anexo('Desde el 21 de diciembre de 2026 trabaja en la obra Parque Sur.')), null)
  assert.equal(leer(anexo('Trabaja en la obra Edificio Torre B.')), null)
  assert.equal(leer(anexo('Desde el 31 de febrero de 2026 trabaja en la obra Edificio Torre B.')), null)
  assert.equal(leer(anexo('Desde el 21 de diciembre de 2026 trabaja en la obra Edificio Torre B.'), { ...MARIO, rut: '13.765.482-2' }), null)
})
