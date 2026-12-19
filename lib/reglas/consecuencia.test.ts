import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ordenarPorConsecuencia, type CasoDelDia } from './consecuencia'

const HOY = '2026-12-19'
const caso = (id: string, resto: Partial<CasoDelDia> = {}): CasoDelDia => ({
  id,
  tipo: 'contrato_por_vencer',
  clave: `contrato_por_vencer:${id}:2026-12-24`,
  estado: 'esperando_aprobacion',
  nombre: `Persona ${id}`,
  contratista: 'Pinturas Soto',
  plazo: null,
  abiertoEn: '2026-12-10T12:00:00Z',
  retencion: null,
  ...resto,
})

test('primero quien no puede entrar mañana, después la plata, después el resto por fecha', () => {
  const lugares = ordenarPorConsecuencia(HOY, [
    caso('lejos', { clave: 'contrato_por_vencer:lejos:2026-12-28' }),
    caso('plata', { tipo: 'ausencias_repetidas', clave: 'ausencias_repetidas:plata:2026-12-16', retencion: { monto: 120000, estado: 'aprobada' } }),
    caso('cerca', { clave: 'contrato_por_vencer:cerca:2026-12-22' }),
    caso('hoy', { clave: 'contrato_por_vencer:hoy:2026-12-19' }),
  ])
  assert.deepEqual(lugares.map((l) => l.id), ['hoy', 'plata', 'cerca', 'lejos'])
  assert.deepEqual(lugares.map((l) => l.orden), [1, 2, 3, 4])
  assert.deepEqual(lugares.map((l) => l.grupo), ['no_entra', 'plata', 'resto', 'resto'])
  assert.match(lugares[0]!.porQueAhora, /Vence hoy: mañana no puede entrar si no se firma la prórroga/)
  assert.match(lugares[1]!.porQueAhora, /Toca \$120\.000 retenidos a Pinturas Soto/)
  assert.match(lugares[2]!.porQueAhora, /Vence en 3 días: mañana puede entrar igual/)
})

test('un papel vencido y una meta de mañana también dejan fuera', () => {
  const lugares = ordenarPorConsecuencia(HOY, [
    caso('nada', { tipo: 'sin_respuesta', clave: 'sin_respuesta:x', plazo: '2026-12-20' }),
    caso('meta', { tipo: 'meta_pendiente', clave: 'meta:m:0', plazo: '2026-12-20', estado: 'esperando_respuesta' }),
    caso('papel', { tipo: 'papel_por_vencer', clave: 'papel_por_vencer:p:d:2026-12-18' }),
  ])
  assert.deepEqual(lugares.map((l) => [l.id, l.grupo]), [['papel', 'no_entra'], ['meta', 'no_entra'], ['nada', 'resto']])
  assert.match(lugares[0]!.porQueAhora, /Venció el 18 de diciembre de 2026: no puede entrar hasta que llegue el papel nuevo/)
  assert.match(lugares[1]!.porQueAhora, /Tiene que entrar mañana/)
  assert.match(lugares[2]!.porQueAhora, /No impide entrar a nadie mañana/)
})

test('un contrato que vence mañana todavía deja entrar mañana', () => {
  const [l] = ordenarPorConsecuencia(HOY, [caso('m', { clave: 'contrato_por_vencer:m:2026-12-20' })])
  assert.equal(l!.grupo, 'resto')
  assert.match(l!.porQueAhora, /Vence mañana: puede entrar mañana, pero pasado mañana necesita la prórroga firmada/)
})

test('entre retenciones, primero la de más plata', () => {
  const lugares = ordenarPorConsecuencia(HOY, [
    caso('poca', { tipo: 'sin_respuesta', clave: 'a', retencion: { monto: 50000, estado: 'pendiente' } }),
    caso('mucha', { tipo: 'sin_respuesta', clave: 'b', retencion: { monto: 900000, estado: 'aprobada' } }),
  ])
  assert.deepEqual(lugares.map((l) => l.id), ['mucha', 'poca'])
  assert.match(lugares[1]!.porQueAhora, /retención de \$50\.000 a Pinturas Soto que espera decisión/)
})

test('a quien la portería ya dejó afuera va primero', () => {
  const lugares = ordenarPorConsecuencia(HOY, [
    caso('hoy', { clave: 'contrato_por_vencer:hoy:2026-12-19' }),
    caso('porteria', { tipo: 'ingreso_impedido', clave: 'ingreso_impedido:p', plazo: '2026-12-20', abiertoEn: '2026-12-19T08:00:00Z', estado: 'esperando_respuesta' }),
  ])
  assert.deepEqual(lugares.map((l) => [l.id, l.grupo]), [['hoy', 'no_entra'], ['porteria', 'no_entra']])
  assert.match(lugares[1]!.porQueAhora, /Ya no pudo entrar a la obra/)
})
