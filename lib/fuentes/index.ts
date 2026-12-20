import { readFileSync } from 'node:fs'
import path from 'node:path'
import { conectores } from './conectores'
import { revisarFuentes } from './revisar'
import { Fuentes, type RevisionDeFuentes } from './tipos'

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
