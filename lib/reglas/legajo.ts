import { contieneFrase, normalizar } from './texto'

// Los tres papeles de agente/instrucciones/05-documentos-de-ingreso.md, con las formas en que
// suelen venir escritos. La lista definitiva la confirma legal en contenido/legal/legajo.md.
// Cada papel es la constancia de una obligación del empleador (DS 44 de 2024, arts. 15 y 56; EPP:
// Ley 16.744 art. 68 y DS 594 art. 53). La ley exige la conducta, no la hoja firmada: POR CONFIRMAR.
export const PAPELES_EXIGIDOS = [
  {
    nombre: 'Derecho a saber (información de riesgos)',
    formas: ['derecho a saber', 'obligación de informar', 'información de riesgos', 'riesgos laborales'],
  },
  {
    nombre: 'Entrega de elementos de protección personal',
    formas: ['elementos de protección personal', 'EPP'],
  },
  { nombre: 'Entrega del reglamento interno', formas: ['reglamento interno'] },
]

/** Código de un papel del legajo a partir de su nombre o su título: «derecho_a_saber». */
export function codigoDePapel(nombre: string): string | null {
  const papel = PAPELES_EXIGIDOS.find(({ formas }) => formas.some((forma) => contieneFrase(nombre, forma)))
  return papel ? normalizar(papel.formas[0]!).toLowerCase().replaceAll(' ', '_') : null
}

/** `firmado` es null si el papel no se pudo leer. */
export type Papel = { documentoId: string; nombre: string; firmado: boolean | null }

export function buscarPapel(papeles: Papel[], formas: string[]): Papel | undefined {
  const iguales = papeles.filter((p) => formas.some((forma) => contieneFrase(p.nombre, forma)))
  return iguales.find((p) => p.firmado) ?? iguales[0]
}
