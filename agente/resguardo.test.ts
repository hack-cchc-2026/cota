import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { LecturaDeTrabajador } from '../lib/tipos'
import { resguardar, sonAntecedentes } from './resguardo'

const dato = (campo: LecturaDeTrabajador['datos'][number]['campo'], valor: string, texto = valor) => ({
  campo,
  valor,
  pagina: 1,
  texto,
})

const lectura = (cambios: Partial<LecturaDeTrabajador>): LecturaDeTrabajador => ({
  tipo: 'contrato_trabajo',
  titulo: 'Contrato de trabajo',
  datos: [dato('fecha_inicio', '2026-12-07')],
  firmas: [],
  ilegibles: [],
  nacimiento: '',
  identificacion: 'cedula',
  acredita: { tipo: 'ninguno', favorable: 'no_dice', hasta: '', pagina: 1, texto: '' },
  ...cambios,
})

test('la edad se mira al empezar y la fecha de nacimiento no queda', () => {
  const menor = resguardar(lectura({ nacimiento: '2010-03-14' }), '2026-12-19')
  assert.equal(menor.cumpleEdadMinima, false)
  assert.doesNotMatch(JSON.stringify(menor), /2010|nacimiento/)
  assert.equal(resguardar(lectura({ nacimiento: '2008-12-07' }), '2026-12-19').cumpleEdadMinima, true)
  assert.equal(resguardar(lectura({ nacimiento: '2008-12-08' }), '2026-12-19').cumpleEdadMinima, false)
  assert.equal(resguardar(lectura({}), '2026-12-19').cumpleEdadMinima, undefined)
})

test('queda que hace falta un permiso, no la nacionalidad ni el pasaporte', () => {
  const frase = 'Yoel Marcano Rivas, pasaporte N.º 148220917 y RUT provisorio 27.418.365-9, de nacionalidad venezolana'
  const ficha = resguardar(
    lectura({
      identificacion: 'pasaporte_o_rut_provisorio',
      datos: [
        dato('trabajador_nombre', 'Yoel Marcano Rivas', frase),
        dato('trabajador_rut', '27.418.365-9', frase),
      ],
    }),
    '2026-12-19',
  )
  assert.equal(ficha.exigePermiso, true)
  assert.doesNotMatch(JSON.stringify(ficha), /pasaporte|148220917|venezolana|provisorio/)
})

test('de un examen quedan solo el resultado y la vigencia', () => {
  const ficha = resguardar(
    lectura({
      tipo: 'papel_legajo',
      titulo: 'Informe médico',
      datos: [dato('contenido', 'presión arterial 13/8'), dato('trabajador_rut', '15.872.946-6')],
      acredita: { tipo: 'examen_altura', favorable: 'si', hasta: '2027-06-30', pagina: 1, texto: 'Vigente hasta el 30 de junio de 2027' },
    }),
    '2026-12-19',
  )
  assert.equal(ficha.acredita?.hasta, '2027-06-30')
  assert.doesNotMatch(JSON.stringify(ficha), /presión|médico/)
})

test('de un certificado de antecedentes no queda nada', () => {
  const ficha = resguardar(
    lectura({
      titulo: 'Certificado',
      datos: [dato('contenido', 'registra una condena')],
      acredita: { tipo: 'antecedentes', favorable: 'no', hasta: '', pagina: 1, texto: 'condena' },
    }),
    '2026-12-19',
  )
  assert.doesNotMatch(JSON.stringify(ficha), /condena/)
})

test('un documento llamado como un certificado de antecedentes no se lee', () => {
  assert.ok(sonAntecedentes('CertificadoAntecedentes'))
  assert.ok(sonAntecedentes('certificado de antecedente'))
  assert.ok(!sonAntecedentes('Contrato de trabajo'))
})
