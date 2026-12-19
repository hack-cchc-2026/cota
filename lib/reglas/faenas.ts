import { contieneFrase, normalizar } from './texto'

export type Faena = { nombre: string; oficios: string[] }

/**
 * true solo si la tabla lo dice. Un false no significa que la función no cubra la faena,
 * sino que la tabla no alcanza para saberlo y hay que juzgarlo.
 */
export function cubreFaena(funcion: string, faena: string, tabla: Faena[]): boolean {
  if (normalizar(funcion) === normalizar(faena)) return true
  return tabla
    .filter((f) => contieneFrase(faena, f.nombre))
    .some((f) => f.oficios.some((oficio) => contieneFrase(funcion, oficio)))
}
