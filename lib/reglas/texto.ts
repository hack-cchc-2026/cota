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

/**
 * Para el nombre de un archivo: sin tildes, mayúsculas ni separadores, y en singular o plural.
 * CertificadoAntecedentes.pdf, certificado_de_antecedente.jpg y Antecedentes-2026 calzan.
 */
export function pareceAntecedentes(nombreDeArchivo: string): boolean {
  return normalizar(nombreDeArchivo).replace(/[^A-Z0-9]/g, '').includes('ANTECEDENTE')
}

/** No mira los espacios: un PDF puede cortar la línea en medio de un RUT, después del guion. */
export function citaExiste(textoLeido: string, cita: string): boolean {
  const sinEspacios = (texto: string) => normalizar(texto).replaceAll(' ', '')
  const buscada = sinEspacios(cita)
  return buscada !== '' && sinEspacios(textoLeido).includes(buscada)
}

/**
 * Si el texto copia un trozo del otro: cinco palabras seguidas iguales. Sirve para que el motivo
 * de un rechazo, que lee solo quien lo escribió, no termine en el texto de la otra parte.
 */
export function copiaUnTrozo(texto: string, de: string, palabras = 5): boolean {
  const suyas = enPalabras(de).trim().split(' ').filter(Boolean)
  const donde = enPalabras(texto)
  if (suyas.length < palabras) return suyas.length > 0 && donde.includes(enPalabras(de))
  for (let i = 0; i + palabras <= suyas.length; i++) {
    if (donde.includes(` ${suyas.slice(i, i + palabras).join(' ')} `)) return true
  }
  return false
}
