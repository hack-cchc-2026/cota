import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FichaTrabajador } from '../tipos'
import { contratoVigente } from './index'

type Datos = Partial<Record<FichaTrabajador['datos'][number]['campo'], string>>

const papel = (
  documentoId: string,
  tipo: FichaTrabajador['tipo'],
  datos: Datos,
  firman: ('trabajador' | 'empleador')[] = ['trabajador', 'empleador'],
) => ({
  documentoId,
  ficha: {
    tipo,
    titulo: tipo,
    datos: Object.entries(datos).map(([campo, valor]) => ({ campo, valor, pagina: 1, texto: valor })),
    firmas: firman.map((quien) => ({ quien, presente: true, pagina: 1 })),
    ilegibles: [],
  } as unknown as FichaTrabajador,
})

const contrato = papel('contrato', 'contrato_trabajo', { funcion: 'pintor', fecha_termino: '2026-12-24' })

test('un anexo firmado por los dos cambia solo lo que dice', () => {
  const vigente = contratoVigente([papel('anexo', 'anexo', { fecha_termino: '2027-04-30' }), contrato])
  assert.equal(vigente.dato('fecha_termino')?.valor, '2027-04-30')
  assert.equal(vigente.dato('fecha_termino')?.cita.documentoId, 'anexo')
  assert.deepEqual(vigente.datos, { fecha_termino: '2027-04-30', funcion: 'pintor' })
})

test('un anexo sin las dos firmas no prorroga nada', () => {
  const anexo = papel('anexo', 'anexo', { fecha_termino: '2027-04-30' }, ['empleador'])
  assert.equal(contratoVigente([anexo, contrato]).dato('fecha_termino')?.valor, '2026-12-24')
})

test('un anexo que no habla del plazo no esconde el del contrato', () => {
  const anexo = papel('anexo', 'anexo', { remuneracion: '700000' })
  assert.equal(contratoVigente([anexo, contrato]).dato('fecha_termino')?.valor, '2026-12-24')
  assert.equal(contratoVigente([]).datos, null)
})
