import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CRITERIOS } from '../fuentes/tipos'
import { analizarRetencion, type HechosDelMes, type RespuestasDeQuienDecide } from './analisis-de-retencion'

const HECHOS: HechosDelMes = {
  hoy: '2026-12-19',
  periodo: '2026-11',
  hallazgos: [
    { regla: 'declara_deuda', descripcion: 'El F30-1 declara una deuda.' },
    { regla: 'sin_cotizar', descripcion: 'Una persona trabajó y no aparece en la planilla.' },
  ],
  monto: 1_200_000,
  montoEnUnPapel: true,
  contratoPideElCertificado: true,
  aprobada: false,
}
const analizar = (h: Partial<HechosDelMes> = {}, r: Partial<RespuestasDeQuienDecide> = {}) => {
  const analisis = analizarRetencion({ ...HECHOS, ...h }, { porPagar: 9_000_000, infraccionDeLaDT: false, ...r })
  return { ...analisis, estado: Object.fromEntries(analisis.criterios.map(({ clave, estado }) => [clave, estado])) }
}

test('con deuda en un papel y plata por pagar se puede retener ese monto', () => {
  const { decision, monto, estado } = analizar()
  assert.equal(decision, 'retener')
  assert.equal(monto, 1_200_000)
  assert.deepEqual(Object.keys(estado), [...CRITERIOS])
  assert.ok(Object.entries(estado).every(([clave, e]) => e === (clave === 'destino' ? 'por_revisar' : 'cumple')))
})

test('una estimación no alcanza para retener: se suspende el pago si el contrato lo dice', () => {
  assert.equal(analizar({ montoEnUnPapel: false }).decision, 'suspender_pago_por_contrato')
  assert.equal(analizar({ montoEnUnPapel: false, contratoPideElCertificado: false }).decision, 'revisar_con_abogado')
  assert.equal(analizar({ montoEnUnPapel: false }).estado.monto, 'por_revisar')
})

test('un certificado sin deuda no deja retener, aunque la planilla no calce', () => {
  const { decision, estado } = analizar({ hallazgos: [{ regla: 'dias_sin_cotizar', descripcion: 'Faltan dos días.' }] })
  assert.equal(decision, 'no_retener')
  assert.equal(estado.acreditacion, 'no_cumple')
})

test('si el certificado no ha llegado, se espera el plazo', () => {
  const hallazgos: HechosDelMes['hallazgos'] = [{ regla: 'falta_f30_1', descripcion: 'Falta el F30-1.' }]
  const antes = analizar({ hallazgos, hoy: '2026-12-10', monto: null })
  assert.deepEqual([antes.decision, antes.estado.plazo], ['no_retener', 'no_cumple'])
  const despues = analizar({ hallazgos, hoy: '2026-12-11', monto: null })
  assert.deepEqual([despues.decision, despues.estado.plazo], ['suspender_pago_por_contrato', 'cumple'])
})

test('se retiene hasta lo que queda por pagar, y sin saldo no hay de dónde', () => {
  assert.equal(analizar({}, { porPagar: 500_000 }).monto, 500_000)
  assert.equal(analizar({}, { porPagar: 0 }).decision, 'pagar_por_subrogacion')
  assert.equal(analizar({}, { porPagar: null }).estado.saldo, 'por_revisar')
})

test('una infracción que informó la Dirección del Trabajo también es motivo', () => {
  const { decision, estado } = analizar({ hallazgos: [], monto: null }, { infraccionDeLaDT: true })
  assert.equal(estado.acreditacion, 'cumple')
  assert.equal(decision, 'revisar_con_abogado')
})

test('ya aprobada, lo que sigue es pagar', () => {
  assert.equal(analizar({ aprobada: true }).decision, 'pagar_lo_retenido')
})
