import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clausulaDeRetencion, decidirRetencion, type EntradaDeRetencion } from './retencion'

// Código del Trabajo arts. 183-B, 183-C y 183-D; Decreto 319 art. 23. POR CONFIRMAR CON EL ABOGADO.
const BASE: EntradaDeRetencion = {
  hoy: '2026-12-11',
  plazoDeAcreditacion: '2026-12-10',
  certificado: { estado: 'sin_deuda', montoDeuda: null },
  sinAcreditar: [],
  deudas: [],
  infraccionesDT: [],
  porPagar: 18_000_000,
  contratoCondicionaElPago: true,
  retenido: null,
  otrosMotivos: [],
}
const COTIZACION = { concepto: 'cotizaciones' as const, monto: 1_200_000, acreedor: 'AFP de Rosa Muñoz', documento: 'planilla de noviembre' }

test('con el certificado sin deuda y que cubre a todos, no se retiene', () => {
  const r = decidirRetencion(BASE)
  assert.equal(r.decision, 'no_retener')
  assert.equal(r.monto, null)
})

test('certificado con deuda y monto: retener solo ese monto, antes de pagar', () => {
  const r = decidirRetencion({ ...BASE, certificado: { estado: 'con_deuda', montoDeuda: 2_500_000 } })
  assert.equal(r.decision, 'retener')
  assert.equal(r.monto, 2_500_000)
  assert.ok(r.pasos.some((p) => /resto del estado de pago/.test(p)))
  assert.ok(r.fundamentos.some((f) => /183-C inc. 3/.test(f.fuente)))
})

test('las deudas con papel mandan sobre el monto del certificado', () => {
  const r = decidirRetencion({ ...BASE, certificado: { estado: 'con_deuda', montoDeuda: 9_000_000 }, deudas: [COTIZACION] })
  assert.equal(r.monto, 1_200_000)
})

test('el certificado no llegó y no venció el plazo: no se retiene todavía', () => {
  const r = decidirRetencion({ ...BASE, hoy: '2026-12-05', certificado: { estado: 'no_llego', montoDeuda: null } })
  assert.equal(r.decision, 'no_retener')
  assert.ok(r.pasos.some((p) => /dentro del plazo/.test(p)))
})

test('no llegó, venció el plazo y no se sabe cuánto: el contrato permite no tramitar el pago', () => {
  const r = decidirRetencion({ ...BASE, certificado: { estado: 'no_llego', montoDeuda: null } })
  assert.equal(r.decision, 'suspender_pago_por_contrato')
  assert.equal(r.certeza, 'contrato')
})

test('sin cláusula en el contrato y sin monto, se revisa con el abogado', () => {
  const r = decidirRetencion({ ...BASE, contratoCondicionaElPago: false, certificado: { estado: 'no_llego', montoDeuda: null } })
  assert.equal(r.decision, 'revisar_con_abogado')
})

test('un trabajador que no aparece en el certificado abre la retención por su deuda', () => {
  const r = decidirRetencion({ ...BASE, sinAcreditar: ['Rosa Muñoz'], deudas: [COTIZACION] })
  assert.equal(r.decision, 'retener')
  assert.equal(r.monto, 1_200_000)
})

test('la deuda supera lo que queda por pagar: se retiene todo lo pendiente y se advierte', () => {
  const r = decidirRetencion({ ...BASE, porPagar: 500_000, certificado: { estado: 'con_deuda', montoDeuda: 2_500_000 } })
  assert.equal(r.monto, 500_000)
  assert.ok(r.advertencias.some((a) => /supera/.test(a)))
})

test('sin nada por pagar no hay de dónde retener: pago por subrogación', () => {
  const r = decidirRetencion({ ...BASE, porPagar: 0, certificado: { estado: 'con_deuda', montoDeuda: 2_500_000 } })
  assert.equal(r.decision, 'pagar_por_subrogacion')
})

test('lo retenido y no pagado se debe pagar al acreedor', () => {
  const r = decidirRetencion({
    ...BASE,
    certificado: { estado: 'con_deuda', montoDeuda: 2_500_000 },
    retenido: { monto: 2_500_000, pagadoAlAcreedor: 0 },
  })
  assert.equal(r.decision, 'pagar_lo_retenido')
  assert.equal(r.monto, 2_500_000)
})

test('si el contratista acreditó después, se libera lo retenido', () => {
  const r = decidirRetencion({ ...BASE, retenido: { monto: 2_500_000, pagadoAlAcreedor: 0 } })
  assert.equal(r.decision, 'liberar')
})

test('una infracción de cotizaciones notificada por la DT permite retener', () => {
  const r = decidirRetencion({ ...BASE, infraccionesDT: [{ concepto: 'cotizaciones', monto: 800_000 }] })
  assert.equal(r.decision, 'retener')
  assert.equal(r.monto, 800_000)
})

test('multas, calidad o una infracción ajena no sirven para retener', () => {
  const r = decidirRetencion({ ...BASE, otrosMotivos: ['Multa por atraso'], infraccionesDT: [{ concepto: 'otra', monto: 300_000 }] })
  assert.equal(r.decision, 'no_retener')
  assert.equal(r.noSirven.length, 2)
})

test('retener no es guardar la plata: los pasos piden pagar con recibo y comprobante', () => {
  const r = decidirRetencion({ ...BASE, certificado: { estado: 'con_deuda', montoDeuda: 2_500_000 } })
  assert.ok(r.pasos.some((p) => /recibo firmado/.test(p) && /no es guardar/.test(p)))
})

test('la cláusula del contrato marco que permite retener se encuentra entre las leídas', () => {
  const sexta = {
    texto: 'el Mandante puede retener del estado de pago el monto necesario para cubrir esas obligaciones',
    pagina: 3,
  }
  const garantia = { texto: 'De cada estado de pago se retiene un 5 % como garantía de correcta ejecución.', pagina: 3 }
  assert.deepEqual(
    clausulaDeRetencion({ datos: [], condiciones: [garantia, { ...sexta, texto: `trabajadores con días trabajados sin cotizar, ${sexta.texto}` }] })?.pagina,
    3,
  )
  assert.equal(clausulaDeRetencion({ datos: [], condiciones: [garantia] }), null)
  assert.equal(clausulaDeRetencion(null), null)
})
