import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estadoDePagoEstimado, leerPesos } from './estado-de-pago'

const PRECIO = 'El precio es la suma alzada de $186.500.000 (ciento ochenta y seis millones quinientos mil pesos) más IVA'
const PLAZO = 'La faena comienza el 2 de noviembre de 2026 y termina el 30 de abril de 2027.'
const reglas = (precio: string | null) => ({
  datos: [
    ...(precio === null ? [] : [{ campo: 'monto', valor: precio, pagina: 2, texto: PRECIO }]),
    { campo: 'fecha_inicio', valor: '2026-11-02', pagina: 1, texto: PLAZO },
    { campo: 'fecha_termino', valor: '2027-04-30', pagina: 1, texto: PLAZO },
  ],
})

test('reparte el precio del contrato marco entre los meses del plazo y dice de dónde sale', () => {
  const estimado = estadoDePagoEstimado(reglas('$186.500.000 más IVA'), '2026-11')
  assert.ok(estimado)
  assert.equal(estimado.meses, 6)
  assert.equal(estimado.monto, 31_083_333)
  assert.equal(estimado.pagina, 2)
  assert.equal(estimado.cita, PRECIO)
  assert.match(estimado.explicacion, /^Estimación: .*\$186\.500\.000 \(página 2\).*6 meses.*noviembre de 2026 a abril de 2027/)
})

test('sin precio, sin plazo o fuera del plazo no hay cifra', () => {
  assert.equal(estadoDePagoEstimado(reglas(null), '2026-11'), null)
  assert.equal(estadoDePagoEstimado(reglas('a convenir'), '2026-11'), null)
  assert.equal(estadoDePagoEstimado(reglas('186500000'), '2027-05'), null)
  assert.equal(estadoDePagoEstimado(reglas('186500000'), '2026-10'), null)
  assert.equal(estadoDePagoEstimado(null, '2026-11'), null)
  assert.equal(estadoDePagoEstimado({ datos: [] }, '2026-11'), null)
})

test('lee pesos escritos de varias formas', () => {
  assert.equal(leerPesos('$186.500.000 más IVA'), 186_500_000)
  assert.equal(leerPesos('186500000'), 186_500_000)
  assert.equal(leerPesos('suma alzada'), null)
})
