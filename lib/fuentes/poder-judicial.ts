import { z } from 'zod'
import { consultaDelCaso, leerCostas } from './costas'
import type { ConectorDeSentencias } from './tipos'

// El buscador de sentencias del Poder Judicial, a través de la API de Croma. Documentación:
// https://docs.usecroma.com. Cada llamada cuesta un crédito: buscar casos parecidos gasta uno por
// la búsqueda y uno por cada fallo que se lee.

const API = 'https://api.croma.run/cl/pjud'
const PORTAL = 'https://www.pjud.cl/portal-unificado-sentencias'
const ESPERA_MS = 20_000
const ANOS_HACIA_ATRAS = 3

const Fallo = z.object({
  id: z.string(),
  case_number: z.string().nullable(),
  ruling_date: z.iso.date().nullable(),
  court: z.string().nullable(),
  outcome: z.string().nullish(),
  decision: z.string().nullish(),
  matters: z.array(z.string()).nullish(),
  anonymized: z.boolean().nullish(),
  document_url: z.string().nullish(),
})
const Busqueda = z.object({ results: z.array(z.unknown()) })
const Completo = z.object({ ruling: z.object({ content: z.object({ text: z.string() }) }) })

/** De qué trató, con las materias que anota el tribunal. La carátula trae nombres: no se usa. */
const deQueTrato = ({ matters, outcome, decision }: z.infer<typeof Fallo>) => {
  const partes = [matters?.slice(0, 4).join(', '), outcome ?? decision].filter(Boolean).map((p) => p!.toLowerCase())
  return partes.length > 0 ? partes.map((p) => `${p[0]!.toUpperCase()}${p.slice(1)}.`).join(' ').slice(0, 590) : 'El tribunal no anotó la materia.'
}
const enlaceDe = ({ document_url: url }: z.infer<typeof Fallo>) => (url?.startsWith('https://') ? url : PORTAL)

export function conectarPoderJudicial(clave: string): ConectorDeSentencias {
  const pedir = async (ruta: string, cuerpo: object): Promise<unknown> => {
    const respuesta = await fetch(`${API}/${ruta}/v1`, {
      method: 'POST',
      headers: { authorization: `Bearer ${clave}`, 'content-type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(ESPERA_MS),
    })
    if (!respuesta.ok) throw new Error(`El buscador de sentencias respondió ${respuesta.status}.`)
    return respuesta.json()
  }
  const buscarEn = async (ruta: string, query: string, desde: string, limite: number) =>
    Busqueda.parse(await pedir(ruta, { query, from_date: desde, per_page: limite })).results.flatMap((r) => {
      const { data } = Fallo.safeParse(r)
      return data?.case_number && data.ruling_date && data.court
        ? [{ ...data, case_number: data.case_number, ruling_date: data.ruling_date, court: data.court }]
        : []
    })

  return {
    buscar: async ({ texto, desde, limite }) =>
      (await buscarEn('supreme-court-rulings-search', texto, desde, limite)).map((f) => ({
        rol: f.case_number,
        tribunal: f.court,
        fecha: f.ruling_date,
        resumen: deQueTrato(f),
        enlace: enlaceDe(f),
      })),

    parecidos: async (caso, limite) => {
      const desde = new Date()
      desde.setUTCFullYear(desde.getUTCFullYear() - ANOS_HACIA_ATRAS)
      const fallos = await buscarEn('labor-court-rulings-search', consultaDelCaso(caso), desde.toISOString().slice(0, 10), limite)
      return Promise.all(
        fallos.map(async (f) => {
          // Si un fallo no se puede leer, se muestra igual y se dice que las costas no se leyeron.
          const texto = await pedir('labor-court-ruling', { ruling_id: f.id })
            .then((r) => Completo.parse(r).ruling.content.text)
            .catch(() => '')
          const costas = leerCostas(texto)
          return {
            rol: f.case_number,
            tribunal: f.court,
            fecha: f.ruling_date,
            que: deQueTrato(f),
            ...costas,
            // Las palabras del fallo solo van si el Poder Judicial ya le sacó los nombres.
            criterio: f.anonymized ? costas.criterio : null,
            enlace: enlaceDe(f),
          }
        }),
      )
    },
  }
}
