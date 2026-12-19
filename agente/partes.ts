import { PDFDocument } from 'pdf-lib'

// Lo que se puede comprobar de la separación de un PDF sin el modelo ni la base: si las partes
// que dijo el lector sirven, y el corte de las páginas.

export type Parte = { titulo: string; desde: number; hasta: number }

/** Las partes sirven si son dos o más, van en orden, no se pisan y cubren todo el archivo. */
export function partesValidas(paginas: number, partes: Parte[]): boolean {
  if (partes.length < 2) return false
  let esperada = 1
  for (const { desde, hasta } of partes) {
    if (desde !== esperada || hasta < desde || hasta > paginas) return false
    esperada = hasta + 1
  }
  return esperada === paginas + 1
}

/** Un PDF nuevo con las páginas `desde` a `hasta` del original, sin tocarlas. */
export async function cortar(original: PDFDocument, { desde, hasta }: Pick<Parte, 'desde' | 'hasta'>): Promise<Buffer> {
  const parte = await PDFDocument.create()
  const indices = Array.from({ length: hasta - desde + 1 }, (_, i) => desde - 1 + i)
  for (const pagina of await parte.copyPages(original, indices)) parte.addPage(pagina)
  return Buffer.from(await parte.save())
}
