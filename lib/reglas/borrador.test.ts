import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ordenarBorrador } from './borrador'

test('las líneas de firma se quitan y las partes quedan nombradas', () => {
  const texto = [
    'ANEXO DE TRASLADO',
    'El trabajador presta servicios en la obra Edificio Torre B.',
    '',
    '______________________________          ______________________________',
    'EMPLEADOR                                TRABAJADOR',
    'Firma del trabajador: ____________',
  ].join('\n')
  const ordenado = ordenarBorrador(texto)
  assert.doesNotMatch(ordenado, /_{3,}/)
  assert.match(ordenado, /EMPLEADOR\s+TRABAJADOR/)
})

test('una fecha partida es un solo espacio', () => {
  assert.equal(ordenarBorrador('En Santiago, a ____ de ____________ de 2026.'), 'En Santiago, a __________.')
  assert.equal(ordenarBorrador('Rige desde el __/__/____.'), 'Rige desde el __________.')
  assert.equal(ordenarBorrador('El día ___ de _______ del ____.'), 'El día __________.')
  assert.equal(ordenarBorrador('comienza el ____ de ____________ de 202__ (no antes del 2 de noviembre).'), 'comienza el __________ (no antes del 2 de noviembre).')
  assert.equal(ordenarBorrador('termina en 202__.'), 'termina en __________.')
})

test('un dato que falta sigue siendo un espacio, del largo de la maqueta', () => {
  assert.equal(ordenarBorrador('con domicilio en ___.'), 'con domicilio en __________.')
  assert.equal(ordenarBorrador('Todo completo.'), 'Todo completo.')
})
