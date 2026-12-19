export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function enPalabras(texto: string): string {
  return ` ${normalizar(texto).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
}

/** Busca palabras completas: «Torre B» no está en «Torre B2». */
export function contieneFrase(texto: string, frase: string): boolean {
  const buscada = enPalabras(frase)
  return buscada.trim() !== '' && enPalabras(texto).includes(buscada)
}

export function citaExiste(textoLeido: string, cita: string): boolean {
  const buscada = normalizar(cita)
  return buscada !== '' && normalizar(textoLeido).includes(buscada)
}
