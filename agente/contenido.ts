import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Faena } from '../lib/reglas'

// Provisorio hasta que obra publique contenido/obra/faenas.md.
export const FAENAS: Faena[] = [{ nombre: 'pintura', oficios: ['pintor', 'pintora'] }]

// Vacío hasta que legal publique contenido/legal/legajo.md: sin lista confirmada no se
// observa a nadie por un papel que falta.
export const PAPELES_EXIGIDOS: string[] = []

/** Los textos de agente/instrucciones/, uno por situación. */
export function instruccionesDeObra(): string {
  const carpeta = path.join(process.cwd(), 'agente', 'instrucciones')
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith('.md') && archivo !== 'README.md')
    .sort()
    .map((archivo) => readFileSync(path.join(carpeta, archivo), 'utf8').trim())
    .join('\n\n')
}
