import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CRITERIOS, fuentesDeRetencion, PARTES_DEL_CALCULO, type Conectores } from './fuentes'
import { consultaDelCaso, leerCostas } from './fuentes/costas'
import { buscarArticulo, conectarLeyChile } from './fuentes/leychile'
import { conectarPoderJudicial } from './fuentes/poder-judicial'
import { revisarFuentes, sigueIgual } from './fuentes/revisar'

const guardadas = fuentesDeRetencion()
const NADA: Conectores = { leyes: null, sentencias: null }
const sentencia = {
  rol: '99.001-2026',
  tribunal: 'Corte Suprema',
  fecha: '2026-12-01',
  resumen: 'Sentencia inventada.',
  enlace: 'https://ejemplo.cl/99001',
}

test('cada criterio tiene al menos una fuente y las claves no se repiten', () => {
  for (const criterio of CRITERIOS) assert.ok(guardadas.fuentes.some((f) => f.criterios.includes(criterio)), criterio)
  assert.equal(new Set(guardadas.fuentes.map((f) => f.clave)).size, guardadas.fuentes.length)
})

test('toda norma trae su cita y con qué volver a pedirla', () => {
  for (const f of guardadas.fuentes) if (f.clase === 'ley' || f.clase === 'reglamento') assert.ok(f.cita && f.leychile, f.clave)
})

test('sin conectar, queda la copia guardada', async () => {
  const revision = await revisarFuentes(guardadas, NADA)
  assert.deepEqual([revision.leyes, revision.sentencias, revision.nuevas.length], ['sin_conectar', 'sin_conectar', 0])
  assert.ok(revision.fuentes.every((f) => f.revision === 'guardada'))
})

test('la cita se reconoce aunque LeyChile meta notas y saltos de línea', () => {
  assert.ok(sigueIgual('obligaciones que a éstos correspondan [...] de sus trabajadores', 'obligaciones que a éstosNOTA:\ncorrespondan respecto\nde sus  trabajadores.'))
  assert.ok(!sigueIgual('podrá retener', 'deberá retener'))
})

test('si la ley cambió, se avisa', async () => {
  const leyes = { leer: async () => 'Un texto que no tiene nada que ver.' }
  const revision = await revisarFuentes(guardadas, { ...NADA, leyes })
  assert.ok(revision.fuentes.filter((f) => f.leychile).every((f) => f.revision === 'cambio'))
})

test('las sentencias nuevas se suman, sin repetir las conocidas ni aceptar las mal formadas', async () => {
  const sentencias = {
    parecidos: async () => [],
    buscar: async () => [sentencia, { ...sentencia, rol: '53995-2024' }, { ...sentencia, rol: '53.995-2024' }, { ...sentencia, enlace: 'javascript:alert(1)' }],
  }
  const { nuevas } = await revisarFuentes({ ...guardadas, consultas: guardadas.consultas.slice(0, 1) }, { ...NADA, sentencias })
  assert.deepEqual(nuevas.map(({ rol, criterio }) => [rol, criterio]), [['99.001-2026', 'acreditacion']])
})

test('si una API falla o no contesta, el análisis sale igual', async () => {
  const conectores: Conectores = {
    leyes: { leer: () => { throw new Error('sin cuota') } },
    sentencias: { parecidos: async () => [], buscar: () => new Promise(() => {}) },
  }
  const revision = await revisarFuentes(guardadas, conectores, 20)
  assert.deepEqual([revision.leyes, revision.sentencias], ['sin_respuesta', 'sin_respuesta'])
  assert.equal(revision.fuentes.length, guardadas.fuentes.length)
})

test('cada fuente sirve para algo y cada parte del monto que sale de la ley tiene su norma', () => {
  for (const f of guardadas.fuentes) assert.ok(f.criterios.length + f.calculo.length > 0, f.clave)
  for (const parte of PARTES_DEL_CALCULO) assert.ok(guardadas.fuentes.some((f) => f.calculo.includes(parte)), parte)
})

test('lee si hubo costas y por qué, con frases de fallos reales', () => {
  const casos: [string, string, string[]][] = [
    ['III. Que, resultando totalmente vencidas las demandadas se la condena en costas, regulándose las personales en la suma de $1.000.000.', 'hubo_condena', ['perdio_todo']],
    ['V. Que han resultado totalmente vencidas, estimando que no tuvieron motivos plausibles para litigar, por lo tanto serán condenadas en costas.', 'hubo_condena', ['perdio_todo', 'sin_motivo_plausible']],
    ['IV.- Que cada parte pagará sus costas.', 'sin_condena', []],
    ['Que no habiendo sido ninguna de las partes completamente vencida, cada una soportará sus propias costas.', 'sin_condena', ['gano_en_parte']],
    ['Que no se condena en costas a la demandada por haber tenido motivo plausible para litigar.', 'sin_condena', ['con_motivo_plausible']],
    ['Que se acoge la demanda.', 'no_se_lee', []],
  ]
  for (const [texto, costas, motivos] of casos) {
    const leido = leerCostas(`Que la demandante pide que se condene en costas. ${texto} Regístrese y archívese.`.replace(texto === 'Que se acoge la demanda.' ? 'Que la demandante pide que se condene en costas. ' : '', ''))
    assert.deepEqual([leido.costas, leido.motivos], [costas, motivos], texto)
  }
})

test('la búsqueda del caso lleva solo el tipo de problema', () => {
  assert.equal(consultaDelCaso({ cotizaciones: true, sueldos: false, sinCertificado: false }), 'subcontratación cotizaciones costas')
  assert.equal(consultaDelCaso({ cotizaciones: true, sueldos: true, sinCertificado: true }), 'subcontratación cotizaciones remuneraciones información costas')
})

test('encuentra el artículo dentro de la norma de LeyChile', () => {
  const norma = {
    estructura: [{ i: 1, n: 'Libro I', h: [{ i: 2, n: 'Artículo 183 C' }, { i: 3, n: 'Artículo 183' }] }],
    html: [{ i: 1, t: '', h: [{ i: 2, t: '<div class="p">podr&#xE1; <span class="n" id="n_1"><a href="#">LEY 1<br>D.O. 2005</a></span>retener y <div class="n rnp" id="rnp9"><a href="#np9">NOTA</a></div>pagar</div>' }, { i: 3, t: 'otro' }] }],
  }
  assert.equal(buscarArticulo(norma, '183-C'), 'podrá retener y pagar')
  assert.throws(() => buscarArticulo(norma, '999'))
})

/** Reemplaza fetch mientras dura la prueba: aquí nunca se llama a una API real. */
async function conRespuestas(responder: (url: string, cuerpo: unknown) => unknown, prueba: () => Promise<void>) {
  const original = globalThis.fetch
  globalThis.fetch = async (url, opciones) => Response.json(responder(String(url), opciones?.body ? JSON.parse(String(opciones.body)) : null))
  try {
    await prueba()
  } finally {
    globalThis.fetch = original
  }
}

test('LeyChile se pide una vez por norma, aunque se lean varios artículos', async () => {
  let pedidos = 0
  await conRespuestas(
    () => (pedidos++, { estructura: [{ i: 1, n: 'Art. 1' }, { i: 2, n: 'Art. 2' }], html: [{ i: 1, t: 'uno' }, { i: 2, t: 'dos' }] }),
    async () => {
      const leyes = conectarLeyChile('clave-inventada')
      assert.deepEqual(await Promise.all(['1', '2'].map((articulo) => leyes.leer({ idNorma: 9, articulo }))), ['uno', 'dos'])
    },
  )
  assert.equal(pedidos, 1)
})

test('los casos parecidos no muestran la carátula ni las palabras de un fallo con nombres', async () => {
  const fallo = { case_number: 'O-1-2026', ruling_date: '2026-11-03', court: 'Juzgado inventado', case_title: 'PEREZ CON CONSTRUCTORA', matters: ['SUBCONTRATACION'], outcome: null, document_url: null }
  await conRespuestas(
    (url) =>
      url.includes('rulings-search')
        ? { results: [{ ...fallo, id: '1', anonymized: false }, { ...fallo, id: '2', case_number: 'O-2-2026', anonymized: true }, { id: '3' }] }
        : { ruling: { content: { text: 'Que, totalmente vencida la demandada PEREZ, se la condena en costas.' } } },
    async () => {
      const casos = await conectarPoderJudicial('clave-inventada').parecidos({ cotizaciones: true, sueldos: false, sinCertificado: false }, 5)
      assert.deepEqual(casos.map((c) => [c.rol, c.costas, c.motivos, c.criterio === null]), [
        ['O-1-2026', 'hubo_condena', ['perdio_todo'], true],
        ['O-2-2026', 'hubo_condena', ['perdio_todo'], false],
      ])
      assert.ok(!JSON.stringify(casos).includes('CONSTRUCTORA'))
    },
  )
})
