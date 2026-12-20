import { readFileSync } from 'node:fs'
import path from 'node:path'
import { conectores } from './conectores'
import { consultaDelCaso } from './costas'
import { revisarFuentes } from './revisar'
import { Fuentes, type CasoConcreto, type CasoParecido, type RevisionDeFuentes } from './tipos'

export * from './tipos'

const VIGENCIA_MS = 6 * 60 * 60_000

let guardadas: Fuentes | undefined
export function fuentesDeRetencion(): Fuentes {
  guardadas ??= Fuentes.parse(
    JSON.parse(readFileSync(path.join(process.cwd(), 'contenido', 'legal', 'fuentes-de-retencion.json'), 'utf8')),
  )
  return guardadas
}

let ultima: { hasta: number; revision: RevisionDeFuentes } | undefined

/** La revisión de hoy. Se guarda seis horas para no gastar la cuota de las API en cada visita. */
export async function revisionDeFuentes(): Promise<RevisionDeFuentes> {
  if (ultima && ultima.hasta > Date.now()) return ultima.revision
  const revision = await revisarFuentes(fuentesDeRetencion(), conectores)
  // Si alguna no respondió, se intenta de nuevo en la próxima visita.
  if (revision.leyes !== 'sin_respuesta' && revision.sentencias !== 'sin_respuesta') {
    ultima = { hasta: Date.now() + VIGENCIA_MS, revision }
  }
  return revision
}

const CASOS_POR_BUSQUEDA = 5
const VIGENCIA_DE_LOS_CASOS_MS = 24 * 60 * 60_000
const buscados = new Map<string, { hasta: number; casos: Promise<CasoParecido[]> }>()

export type BusquedaDeCasos = { estado: 'sin_conectar' | 'lista' | 'sin_respuesta'; casos: CasoParecido[] }

/**
 * Juicios parecidos a este caso, buscados ahora en el Poder Judicial. La misma búsqueda se recuerda
 * un día, para no gastar créditos. Nunca falla: si la API no está o no responde, lo dice.
 */
export async function casosParecidos(caso: CasoConcreto): Promise<BusquedaDeCasos> {
  if (!conectores.sentencias) return { estado: 'sin_conectar', casos: [] }
  const consulta = consultaDelCaso(caso)
  const guardada = buscados.get(consulta)
  const casos = guardada && guardada.hasta > Date.now() ? guardada.casos : conectores.sentencias.parecidos(caso, CASOS_POR_BUSQUEDA)
  if (casos !== guardada?.casos) buscados.set(consulta, { hasta: Date.now() + VIGENCIA_DE_LOS_CASOS_MS, casos })
  try {
    return { estado: 'lista', casos: await casos }
  } catch (error) {
    console.error('No se pudieron buscar casos parecidos:', error instanceof Error ? error.message : 'error desconocido')
    buscados.delete(consulta)
    return { estado: 'sin_respuesta', casos: [] }
  }
}
