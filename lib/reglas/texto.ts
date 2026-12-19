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

/** No mira los espacios: un PDF puede cortar la línea en medio de un RUT, después del guion. */
export function citaExiste(textoLeido: string, cita: string): boolean {
  const sinEspacios = (texto: string) => normalizar(texto).replaceAll(' ', '')
  const buscada = sinEspacios(cita)
  return buscada !== '' && sinEspacios(textoLeido).includes(buscada)
}
