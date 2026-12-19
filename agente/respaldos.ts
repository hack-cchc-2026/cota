import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Respaldos, type Respaldo } from '../lib/reglas'

/**
 * Los respaldos legales, leídos cada vez: el abogado los confirma sin tocar código. Son un apoyo: si
 * el archivo queda mal escrito, el agente sigue trabajando sin citarlos. La prueba de
 * lib/reglas/respaldos.test.ts es la que avisa.
 */
export function respaldosLegales(): Respaldo[] {
  try {
    const archivo = path.join(process.cwd(), 'contenido', 'legal', 'respaldos.json')
    return Respaldos.parse(JSON.parse(readFileSync(archivo, 'utf8'))).respaldos
  } catch (error) {
    console.error('No se pudieron leer los respaldos legales; se sigue sin citarlos.', error)
    return []
  }
}
