// Los documentos que redacta el modelo salen con las mismas convenciones de la maqueta del contrato
// (contrato-de-trabajo.ts): un solo espacio de diez guiones bajos por dato que falta, aunque sea una
// fecha completa, y sin líneas de firma, porque la firma se hace en la plataforma. Así el candado de
// espacios vacíos solo frena lo que de verdad falta, y cada espacio es un campo en la pantalla.

export const ESPACIO_POR_LLENAR = '__________'

const SOLO_RAYA = /^[\s_.\-–—]*_{3,}[\s_.\-–—]*$/
const LINEA_DE_FIRMA = /^\s*(firma|p\.?\s?p\.?)\b[^\n]*_{3,}|_{3,}[^\n]*\bfirma\b/i
// Un año a medio escribir, como «202__», también es parte del espacio.
const ANO = String.raw`(?:_{2,}|\d{2,3}_+|\d{4})`
const FECHA_PARTIDA = [
  new RegExp(String.raw`_{3,}\s+de\s+_{3,}\s+del?\s+${ANO}`, 'gi'),
  new RegExp(String.raw`_{3,}\s+del?\s+${ANO}`, 'gi'),
  /_{3,}\s+de\s+_{3,}/gi,
  /_+\s*\/\s*_+\s*\/\s*_+/g,
]

export function ordenarBorrador(texto: string): string {
  const lineas = texto
    .split('\n')
    .filter((linea) => !SOLO_RAYA.test(linea) && !LINEA_DE_FIRMA.test(linea))
  let ordenado = lineas.join('\n')
  for (const fecha of FECHA_PARTIDA) ordenado = ordenado.replace(fecha, ESPACIO_POR_LLENAR)
  return ordenado
    .replace(/\b\d{1,3}_{2,}/g, ESPACIO_POR_LLENAR)
    .replace(/_{3,}/g, ESPACIO_POR_LLENAR)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
