import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  ReglasDeDesvinculacion,
  revisarDesvinculacion,
  tipoDeContrato,
  type EntradaDeDesvinculacion,
} from './desvinculacion'

const REGLAS = ReglasDeDesvinculacion.parse(
  JSON.parse(readFileSync('contenido/legal/desvinculacion.json', 'utf8')),
)
const BASE: EntradaDeDesvinculacion = {
  reglas: REGLAS,
  causal: 'vencimiento_plazo',
  hoy: '2026-12-19',
  fechaTermino: '2026-12-31',
  tipo: 'plazo_fijo',
  contratoHasta: '2026-12-31',
  faenaHasta: '2027-04-30',
  cotizacionesPendientes: [],
  licenciaMedica: false,
  fuero: false,
}

// El abogado cambia por_confirmar a medida que confirma: aquí solo se revisa que estén todas.
test('el archivo de reglas se puede leer y trae las causales y los impedimentos', () => {
  assert.ok(REGLAS.causales.length >= 5)
  assert.ok(REGLAS.impedimentos.length >= 3)
})

test('con cotizaciones pendientes se frena y lo primero es ponerse al día', () => {
  const r = revisarDesvinculacion({
    ...BASE,
    cotizacionesPendientes: [{ periodo: '2026-11', descripcion: 'no aparece en la planilla de cotizaciones' }],
  })
  assert.equal(r.conclusion, 'frenar')
  assert.equal(r.impedimentos[0]?.clave, 'cotizaciones_pendientes')
  assert.match(r.pasos[0] ?? '', /cotizaciones/)
})

test('sin impedimentos y con todos los datos, no dice que es legal: dice que no ve impedimentos', () => {
  const r = revisarDesvinculacion(BASE)
  assert.equal(r.conclusion, 'sin_impedimentos_a_la_vista')
})

test('lo que no se sabe queda dicho y no se da por bueno', () => {
  const r = revisarDesvinculacion({ ...BASE, licenciaMedica: null, fuero: null, cotizacionesPendientes: null })
  assert.equal(r.conclusion, 'con_riesgos')
  assert.equal(r.sinDatos.length, 3)
})

test('una ausencia justificada en curso se mira antes de firmar, sin decir de qué se trata', () => {
  const enCurso = { desde: '2026-12-14', hasta: '2026-12-23' }
  const conLicencia = revisarDesvinculacion({ ...BASE, licenciaMedica: null, ausenciaEnCurso: { ...enCurso, impide: true } })
  assert.equal(conLicencia.conclusion, 'frenar')
  const otra = revisarDesvinculacion({ ...BASE, licenciaMedica: null, ausenciaEnCurso: { ...enCurso, impide: false } })
  assert.equal(otra.conclusion, 'con_riesgos')
  // El texto es el mismo en los dos casos: la constructora también lo lee.
  assert.equal(conLicencia.impedimentos[0]?.texto, otra.riesgos[0]?.texto)
  assert.deepEqual(conLicencia.sinDatos, [])
})

test('los días que el empleador ya justificó no sirven para la causal de inasistencia', () => {
  const pedir = (causal: string) => revisarDesvinculacion({ ...BASE, causal, diasYaJustificados: [{ desde: '2026-12-14', hasta: '2026-12-15' }] })
  assert.match(pedir('inasistencia').riesgos.find((x) => x.clave === 'dias_ya_justificados')?.texto ?? '', /lunes 14 al martes 15/)
  assert.equal(pedir('vencimiento_plazo').riesgos.length, 0)
})

test('vencimiento del plazo en otra fecha que la del contrato es un riesgo', () => {
  const r = revisarDesvinculacion({ ...BASE, fechaTermino: '2026-12-22' })
  assert.ok(r.riesgos.some((x) => x.clave === 'fecha_distinta_del_contrato'))
})

test('conclusión de la obra con la faena siguiendo es un riesgo', () => {
  const r = revisarDesvinculacion({ ...BASE, causal: 'conclusion_obra', tipo: 'obra_faena' })
  assert.ok(r.riesgos.some((x) => x.clave === 'faena_sigue'))
})

test('necesidades de la empresa con menos de 30 días de aviso', () => {
  const r = revisarDesvinculacion({ ...BASE, causal: 'necesidades_empresa' })
  assert.ok(r.riesgos.some((x) => x.clave === 'aviso_corto'))
})

test('una causal que no corresponde al tipo de contrato', () => {
  const r = revisarDesvinculacion({ ...BASE, causal: 'conclusion_obra' })
  assert.ok(r.riesgos.some((x) => x.clave === 'causal_no_calza_con_contrato'))
})

test('el tipo de contrato sale del plazo escrito', () => {
  assert.equal(tipoDeContrato('Hasta la conclusión de la faena de pintura', undefined), 'obra_faena')
  assert.equal(tipoDeContrato('Indefinido', undefined), 'indefinido')
  assert.equal(tipoDeContrato(undefined, '2026-12-31'), 'plazo_fijo')
  assert.equal(tipoDeContrato(undefined, undefined), null)
})

// Código del Trabajo arts. 161 inc. final y 162 inc. 5. POR CONFIRMAR CON EL ABOGADO.
test('con licencia médica, necesidades de la empresa frena', () => {
  const r = revisarDesvinculacion({ ...BASE, causal: 'necesidades_empresa', tipo: 'indefinido', licenciaMedica: true })
  assert.equal(r.conclusion, 'frenar')
  assert.ok(r.impedimentos.some((i) => i.clave === 'licencia_medica'))
})

test('con licencia médica, el vencimiento del plazo no frena: queda como riesgo', () => {
  const r = revisarDesvinculacion({ ...BASE, licenciaMedica: true })
  assert.notEqual(r.conclusion, 'frenar')
  assert.ok(r.riesgos.some((i) => i.clave === 'licencia_medica'))
})

test('el mutuo acuerdo no se frena por cotizaciones pendientes', () => {
  const r = revisarDesvinculacion({
    ...BASE,
    causal: 'mutuo_acuerdo',
    cotizacionesPendientes: [{ periodo: '2026-11', descripcion: 'sin pagar' }],
  })
  assert.ok(!r.impedimentos.some((i) => i.clave === 'cotizaciones_pendientes'))
})
