import type { ConectorDeLeyes } from './tipos'

// La API de LeyChile (Biblioteca del Congreso Nacional). Entrega la norma completa: se guarda seis
// horas para gastar una consulta por norma y no una por artículo. La cuota es de 500 al día.

const SERVICIO = 'https://www.bcn.cl/leychile/api/v1/servicio/7.2/'
const VIGENCIA_MS = 6 * 60 * 60_000
const ESPERA_MS = 60_000

type Nodo = { i?: number; n?: string; t?: string; h?: Nodo[] }
export type Norma = { html?: Nodo[]; estructura?: Nodo[] }

const ENTIDADES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

const letra = (codigo: number) => (codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : ' ')

/** Saca las etiquetas y las notas al margen, que LeyChile mete en medio de las frases. Los acentos vienen como &#xED; */
const sinEtiquetas = (html: string) =>
  html
    .replace(/<(span|div) class="n[ "][\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => letra(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n: string) => letra(Number(n)))
    .replace(/&(\w+);/g, (entera, nombre: string) => ENTIDADES[nombre] ?? entera)
    .replace(/\s+/g, ' ')
    .trim()

/** «Artículo 183 C», «Art. 183-C» y «183-C» son el mismo artículo. */
const normalizar = (nombre: string) =>
  nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[º°ª.\-:]/g, ' ')
    .trim()
    .replace(/^art(iculo)?\s*/, '')
    .replace(/\s+/g, ' ')

const todos = (nodos: Nodo[] = []): Nodo[] => nodos.flatMap((nodo) => [nodo, ...todos(nodo.h)])

/** El texto de un artículo dentro de la norma. Si no está, lanza un error: no es lo mismo que haber cambiado. */
export function buscarArticulo(norma: Norma, articulo: string): string {
  const ids = new Set(todos(norma.estructura).filter(({ n }) => normalizar(n ?? '') === normalizar(articulo)).map(({ i }) => i))
  const texto = todos(norma.html)
    .filter(({ i }) => ids.has(i))
    .map(({ t }) => sinEtiquetas(t ?? ''))
    .join(' ')
    .trim()
  if (!texto) throw new Error(`LeyChile no trajo el artículo ${articulo}.`)
  return texto
}

export function conectarLeyChile(clave: string): ConectorDeLeyes {
  const normas = new Map<number, { hasta: number; norma: Promise<Norma> }>()
  const traer = (idNorma: number): Promise<Norma> => {
    const guardada = normas.get(idNorma)
    if (guardada && guardada.hasta > Date.now()) return guardada.norma
    // El error no lleva la dirección: ahí va la clave.
    const norma = fetch(`${SERVICIO}?${new URLSearchParams({ idNorma: String(idNorma), secret: clave })}`, { signal: AbortSignal.timeout(ESPERA_MS) })
      .catch(() => {
        throw new Error('LeyChile no respondió.')
      })
      .then((r) => {
        if (!r.ok) throw new Error(`LeyChile respondió ${r.status}.`)
        return r.json() as Promise<Norma>
      })
    normas.set(idNorma, { hasta: Date.now() + VIGENCIA_MS, norma })
    norma.catch(() => normas.delete(idNorma))
    return norma
  }
  return { leer: async ({ idNorma, articulo }) => buscarArticulo(await traer(idNorma), articulo) }
}
