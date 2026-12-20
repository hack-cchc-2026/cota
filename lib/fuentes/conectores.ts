import { conectarLeyChile } from './leychile'
import { conectarPoderJudicial } from './poder-judicial'
import type { Conectores } from './tipos'

// AQUÍ SE CONECTAN LAS API. Solo falta la clave: se escribe en el .env local o en las variables del
// despliegue, nunca en el código. Sin clave queda en null y la pantalla usa la copia guardada.
const clave = (nombre: string) => process.env[nombre]?.trim() || null

const deLeyChile = clave('LEYCHILE_API_KEY')
const delPoderJudicial = clave('CROMA_API_KEY')

export const conectores: Conectores = {
  leyes: deLeyChile ? conectarLeyChile(deLeyChile) : null,
  sentencias: delPoderJudicial ? conectarPoderJudicial(delPoderJudicial) : null,
}
