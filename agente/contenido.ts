import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import type { Faena } from '../lib/reglas'

// La tabla del final de contenido/obra/faenas.md.
export const FAENAS: Faena[] = [
  {
    nombre: 'pintura',
    oficios: [
      'pintor',
      'pintora',
      'maestro de pintura',
      'ayudante de pintura',
      'empastador',
      'empastadora',
      'barnizador',
      'lacador',
      'lijador',
      'lijadora',
      'preparador de superficies',
    ],
  },
]

/** Los textos de agente/instrucciones/, uno por situación. */
export function instruccionesDeObra(): string {
  const carpeta = path.join(process.cwd(), 'agente', 'instrucciones')
  return readdirSync(carpeta)
    .filter((archivo) => archivo.endsWith('.md') && archivo !== 'README.md')
    .sort()
    .map((archivo) => readFileSync(path.join(carpeta, archivo), 'utf8').trim())
    .join('\n\n')
}
