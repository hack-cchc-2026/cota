import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CampoDeMarco, FichaContratoMarco } from '../tipos'
import { avisoDeVencimiento, cambiosDelMarco, leerHorario, pasoDelDia, reunirMarco, revisarMarco, seTrabaja } from './index'

const COMPLETO: Partial<Record<CampoDeMarco, string>> = {
  mandante_rut: '76.412.835-4',
  contratista_rut: '77.153.294-2',
  obra: 'Edificio Torre B',
  faena: 'Pintura',
  fecha_inicio: '2026-11-02',
  fecha_termino: '2027-04-30',
  horario_obra: 'lunes a viernes de 8:00 a 17:30 horas',
  condiciones_pago: 'mensual',
  documentos_estado_pago: 'F30-1',
  retenciones: '5 %',
  multas: '2 UF',
}

function ficha(
  valores: Partial<Record<CampoDeMarco, string>>,
  tipo: FichaContratoMarco['tipo'] = 'contrato_marco',
  firman: ('mandante' | 'contratista')[] = ['mandante', 'contratista'],
): FichaContratoMarco {
  return {
    tipo,
    titulo: tipo,
    datos: (Object.entries(valores) as [CampoDeMarco, string][]).map(([campo, valor]) => ({
      campo,
      valor,
      pagina: 1,
      texto: valor,
    })),
    condiciones: [],
    firmas: firman.map((quien) => ({ quien, presente: true, pagina: 1 })),
    ilegibles: [],
  }
}

const registro = { obra: 'Torre B', mandanteRut: '76412835-4', contratistaRut: '77153294-2' }
const clases = (f: FichaContratoMarco) => revisarMarco(f, registro).map((p) => p.clase)

test('un contrato marco completo no tiene problemas', () => {
  assert.deepEqual(revisarMarco(ficha(COMPLETO), registro), [])
})

test('lo que falta, lo que no calza y lo que es de otro', () => {
  const { multas: _, ...sinMultas } = COMPLETO
  assert.deepEqual(revisarMarco(ficha(sinMultas), registro), [
    { clase: 'falta', texto: 'No aparecen las multas.' },
  ])
  assert.deepEqual(clases(ficha({ ...COMPLETO, obra: 'Edificio Parque Sur' })), ['ajeno'])
  assert.deepEqual(clases(ficha({ ...COMPLETO, contratista_rut: '76.412.835-4' })), ['ajeno'])
  assert.deepEqual(clases(ficha({ ...COMPLETO, contratista_rut: '77.153.294-3' })), ['dato'])
  assert.deepEqual(clases(ficha({ ...COMPLETO, fecha_termino: '2026-10-30' })), ['dato'])
  assert.deepEqual(clases(ficha(COMPLETO, 'contrato_marco', ['mandante'])), ['firma'])
})

test('un anexo firmado cambia solo su dato y deja su documento', () => {
  const base = { documentoId: 'contrato', ficha: ficha(COMPLETO) }
  const nuevo = { fecha_termino: '2027-06-30', multas: '3 UF por atraso' }
  const unir = (...f: FichaContratoMarco[]) =>
    reunirMarco([base, ...f.map((ficha, i) => ({ documentoId: `anexo${i}`, ficha }))])!
  const con = unir(ficha(nuevo, 'anexo'))
  const de = (campo: CampoDeMarco) =>
    con.ficha.datos.filter((d) => d.campo === campo).map((d) => [d.valor, d.documentoId])
  assert.equal(con.documentoId, 'contrato')
  assert.deepEqual(de('fecha_termino'), [['2027-06-30', 'anexo0']])
  assert.deepEqual(de('faena'), [['Pintura', undefined]])
  assert.deepEqual(de('multas'), [['3 UF por atraso', 'anexo0'], ['2 UF', undefined]])
  assert.deepEqual(
    cambiosDelMarco(base.ficha, con.ficha).map((c) => [c.campo, c.antes, c.ahora]),
    [['fecha_termino', '2027-04-30', '2027-06-30']],
  )
  assert.deepEqual(unir(ficha(nuevo, 'anexo', ['mandante'])), reunirMarco([base]))
  assert.deepEqual(unir(ficha(nuevo, 'otro')), reunirMarco([base]))
  assert.equal(unir(ficha(nuevo, 'anexo'), ficha(COMPLETO)).documentoId, 'anexo1')
  assert.equal(reunirMarco([{ documentoId: 'a', ficha: ficha(nuevo, 'anexo') }]), null)
})

test('la asistencia se recuerda a las 9 y se escala a las 10, en días de trabajo', () => {
  const a = (hora: string) => pasoDelDia(new Date(`2026-12-14T${hora}:00-03:00`))
  assert.deepEqual([a('08:59'), a('09:00'), a('09:59'), a('10:00')], [null, 'recordar', 'recordar', 'escalar'])
  const contrato = { horario: leerHorario(COMPLETO.horario_obra!), desde: '2026-11-02', hasta: '2027-04-30' }
  const abre = (fecha: string) => seTrabaja(fecha, contrato)
  assert.deepEqual(
    ['2026-12-14', '2026-12-19', '2026-12-25', '2026-10-30', '2027-05-03'].map(abre),
    [true, false, false, false, false],
  )
})

test('un vencimiento se avisa 30, 15, 7 y 1 día antes, y al vencer', () => {
  const faltan = (hoy: string) => avisoDeVencimiento('2027-01-10', hoy)
  assert.deepEqual(
    ['2026-12-10', '2026-12-11', '2026-12-25', '2026-12-26', '2027-01-02', '2027-01-03', '2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11'].map(faltan),
    [null, 30, 30, 15, 15, 7, 7, 1, 1, 0],
  )
})
