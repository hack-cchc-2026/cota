import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { FichaTrabajador } from '../tipos'
import { clasificarArchivo, mismoNombre, resumirCarpeta, type EnLaLista } from './carpeta'

const LISTA: EnLaLista[] = [
  { asignacionId: 'a-marcela', nombre: 'Marcela Ivonne Tapia Rojas', rut: '15903417-8' },
  { asignacionId: 'a-bastian', nombre: 'Bastián Alonso Sepúlveda Cid', rut: '17304958-7' },
]

function ficha(tipo: FichaTrabajador['tipo'], titulo: string, datos: [string, string][], acredita?: FichaTrabajador['acredita']): FichaTrabajador {
  return {
    tipo,
    titulo,
    datos: datos.map(([campo, valor]) => ({ campo: campo as FichaTrabajador['datos'][number]['campo'], valor, pagina: 1, texto: valor })),
    firmas: [{ quien: 'trabajador', presente: true, pagina: 1 }],
    ilegibles: [],
    ...(acredita ? { acredita } : {}),
  }
}

test('el RUT leído decide de quién es, aunque el nombre del archivo no diga nada', () => {
  const c = clasificarArchivo(
    ficha('contrato_trabajo', 'CONTRATO DE TRABAJO', [['trabajador_rut', '15.903.417-8'], ['empleador_rut', '77.153.294-2']]),
    LISTA,
  )
  assert.equal(c.asignacionId, 'a-marcela')
  assert.equal(c.tipo, 'contrato_trabajo')
  assert.deepEqual(c.cita, { pagina: 1, texto: '15.903.417-8' })
})

test('el papel sale del título', () => {
  const c = clasificarArchivo(
    ficha('papel_legajo', 'OBLIGACIÓN DE INFORMAR LOS RIESGOS LABORALES (DERECHO A SABER)', [['trabajador_rut', '17.304.958-7']]),
    LISTA,
  )
  assert.equal(c.papel, 'derecho_a_saber')
  assert.equal(c.asignacionId, 'a-bastian')
})

test('alguien que no está en la lista se propone, no se crea', () => {
  const c = clasificarArchivo(
    ficha('papel_legajo', 'ACTA DE ENTREGA DE ELEMENTOS DE PROTECCIÓN PERSONAL', [['trabajador_nombre', 'Camila Belén Oyarzún Parra'], ['trabajador_rut', '19.874.520-0']]),
    LISTA,
  )
  assert.equal(c.asignacionId, null)
  assert.deepEqual(c.trabajadorNuevo, { nombre: 'Camila Belén Oyarzún Parra', rut: '19874520-0' })
  assert.equal(c.papel, 'elementos_de_proteccion_personal')
})

test('sin RUT, el nombre sirve solo si calza con una persona', () => {
  assert.ok(mismoNombre('Marcela Tapia', 'Marcela Ivonne Tapia Rojas'))
  assert.ok(!mismoNombre('Marcela', 'Marcela Ivonne Tapia Rojas'))
  const c = clasificarArchivo(ficha('papel_legajo', 'COMPROBANTE DE ENTREGA DEL REGLAMENTO INTERNO', [['trabajador_nombre', 'Marcela Tapia']]), LISTA)
  assert.equal(c.asignacionId, 'a-marcela')
})

test('un archivo que no nombra a nadie queda sin asignar con el motivo', () => {
  const c = clasificarArchivo(ficha('otro', 'COTIZACIÓN N° 0418', [['empleador_rut', '77.153.294-2']]), LISTA)
  assert.equal(c.asignacionId, null)
  assert.equal(c.trabajadorNuevo, null)
  assert.equal(c.tipo, 'otro')
  assert.match(c.motivo, /COTIZACIÓN/)
})

test('el resumen dice qué falta, qué venció y quién no está en la lista', () => {
  const de = (id: string, f: FichaTrabajador) => ({ documentoId: id, ficha: f, clasificacion: clasificarArchivo(f, LISTA) })
  const marcela = (titulo: string, tipo: FichaTrabajador['tipo'] = 'papel_legajo') => ficha(tipo, titulo, [['trabajador_rut', '15.903.417-8']])
  const bastian = (titulo: string, tipo: FichaTrabajador['tipo'] = 'papel_legajo', acredita?: FichaTrabajador['acredita']) =>
    ficha(tipo, titulo, [['trabajador_rut', '17.304.958-7']], acredita)
  const resultado = resumirCarpeta({
    hoy: '2026-12-19',
    lista: LISTA,
    veredictos: new Map([
      ['a-marcela', { estado: 'apto', razon: null }],
      ['a-bastian', { estado: 'observado', razon: 'El examen de altura está vencido.' }],
    ]),
    archivos: [
      de('1', marcela('CONTRATO DE TRABAJO', 'contrato_trabajo')),
      de('2', marcela('DERECHO A SABER')),
      de('3', marcela('ENTREGA DE ELEMENTOS DE PROTECCIÓN PERSONAL')),
      de('4', marcela('ENTREGA DEL REGLAMENTO INTERNO')),
      de('5', bastian('CONTRATO DE TRABAJO', 'contrato_trabajo')),
      de('6', bastian('DERECHO A SABER')),
      de('7', bastian('ENTREGA DE ELEMENTOS DE PROTECCIÓN PERSONAL')),
      de('8', bastian('EXAMEN DE ALTURA FÍSICA', 'papel_legajo', { tipo: 'examen_altura', favorable: 'si', hasta: '2026-11-30', pagina: 1, texto: '30 de noviembre de 2026' })),
      de('9', ficha('papel_legajo', 'DERECHO A SABER', [['trabajador_nombre', 'Camila Oyarzún'], ['trabajador_rut', '19.874.520-0']])),
      de('10', ficha('otro', 'COTIZACIÓN N° 0418', [])),
    ],
  })
  const [m, b, c] = resultado.trabajadores
  assert.equal(m!.listoParaIngresar, true)
  assert.deepEqual(b!.faltan, ['reglamento_interno'])
  assert.deepEqual(b!.vencidos, [{ documentoId: '8', papel: 'examen_altura', hasta: '2026-11-30' }])
  assert.match(b!.resumen, /Falta el reglamento interno.*venció el 30 de noviembre de 2026.*Queda observado/)
  assert.equal(c!.esNuevo, true)
  assert.deepEqual(resultado.sinAsignar.map((s) => s.documentoId), ['10'])
  assert.match(resultado.resumen, /Ordené 10 archivos: 3 personas\. 1 queda lista.*papeles de Camila Oyarzún, que no está en su lista.*Un archivo no supe/)
})
