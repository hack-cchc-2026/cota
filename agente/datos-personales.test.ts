import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Quien } from '../lib/permisos'
import { hechosPara, instruccionesDeDatos, soloLoNecesario } from './datos-personales'
import { sistema } from './sistema'

const usuario = (rol: 'administrador_obra' | 'administrativo_obra' | 'contratista'): Quien => ({
  tipo: 'usuario', usuarioId: 'u', rol, empresaId: 'e',
})
const hechos = [
  { fuente: 'El caso', texto: 'El contrato de Rosa Muñoz vence el 24.' },
  { fuente: 'Contrato, página 2', texto: '«un sueldo de $600.000, cotiza en AFP Modelo»' },
]

test('a la constructora no le llega el hecho con datos de más, y al empleador sí', () => {
  const visto = hechosPara(usuario('administrativo_obra'), hechos)
  assert.equal(visto[0]!.texto, hechos[0]!.texto)
  assert.doesNotMatch(visto[1]!.texto, /600|Modelo/)
  assert.deepEqual(hechosPara(usuario('contratista'), hechos), hechos)
  assert.deepEqual(hechosPara({ tipo: 'trabajador', trabajadorId: 't' }, hechos), hechos)
})

test('el candado rechaza y dice qué sí puede ir', () => {
  assert.throws(() => soloLoNecesario(['Ausencia', 'Trae diagnóstico de lumbago.']), /no le corresponden/)
  assert.doesNotThrow(() => soloLoNecesario(['Ausencia', null, 'Ausencia justificada del 3 al 10.']))
})

test('las instrucciones del agente llevan la regla', () => {
  assert.ok(sistema().includes(instruccionesDeDatos()))
})
