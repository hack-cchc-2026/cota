import assert from 'node:assert/strict'
import { test } from 'node:test'
import { enRiesgoTemprano, explicarRiesgoTemprano, type PersonaConSenales } from './riesgo-temprano'

const persona = (nombre: string, senales: PersonaConSenales['senales']): PersonaConSenales => ({ nombre, contratista: 'Pinturas Soto', senales })

test('sin señales no se nombra a nadie', () => {
  assert.deepEqual(enRiesgoTemprano([persona('Ana', [])]), [])
  assert.equal(explicarRiesgoTemprano([]), null)
})

test('junta lo de una persona en una línea, desde lo más antiguo', () => {
  const [mario] = enRiesgoTemprano([
    persona('Mario Rojas', [
      { clase: 'papeles_por_corregir', regla: 'lugar_es_la_obra', grave: true, desde: '2026-12-03' },
      { clase: 'sin_cotizar', dias: 2, mes: 'noviembre', desde: '2026-12-10' },
    ]),
  ])
  assert.deepEqual(mario!.motivos, ['su contrato no calza con esta obra', 'faltan 2 días por cotizar en noviembre'])
  assert.equal(mario!.desde, '2026-12-03')
  assert.match(explicarRiesgoTemprano([mario!])!, /- Mario Rojas \(Pinturas Soto\): su contrato no calza con esta obra; faltan 2 días por cotizar en noviembre\. Desde el jueves 3 de diciembre\./)
})

test('primero quien acumula más; a igualdad, lo más antiguo', () => {
  const orden = enRiesgoTemprano([
    persona('Reclamo', [{ clase: 'reclamo_sin_respuesta', dias: 1, desde: '2026-11-01' }]),
    persona('Nuevo', [{ clase: 'trabaja_sin_ingreso', dias: 1, desde: '2026-12-10' }]),
    persona('Antiguo', [{ clase: 'trabaja_sin_ingreso', dias: 4, desde: '2026-12-01' }]),
    persona('Doble', [
      { clase: 'trabaja_sin_ingreso', dias: 1, desde: '2026-12-12' },
      { clase: 'papel_vencido', papel: 'examen_altura', desde: '2026-12-12' },
    ]),
  ]).map((p) => p.nombre)
  assert.deepEqual(orden, ['Doble', 'Antiguo', 'Nuevo', 'Reclamo'])
})

test('no lleva montos ni más de cinco nombres, y dos reglas iguales se dicen una vez', () => {
  const muchas = enRiesgoTemprano(
    Array.from({ length: 7 }, (_, i) =>
      persona(`Persona ${i}`, [
        { clase: 'papeles_por_corregir', regla: 'sueldo_minimo', grave: true, desde: '2026-12-01' },
        { clase: 'papeles_por_corregir', regla: 'otra', grave: false, desde: '2026-12-01' },
        { clase: 'sin_pagar', dias: 1, mes: null, desde: '2026-12-01' },
      ]),
    ),
  )
  assert.deepEqual(muchas[0]!.motivos, ['su contrato tiene algo por corregir', 'falta 1 día por pagar'])
  const texto = explicarRiesgoTemprano(muchas)!
  assert.equal(texto.match(/Persona/g)!.length, 5)
  assert.match(texto, /Y 2 personas más/)
  assert.doesNotMatch(texto, /\$|sueldo|ilegal|multa/i)
})
