const ESPECIALES = /[.*+?^${}()|[\]\\]/g;

/**
 * Parte un texto en tres para marcar una cita dentro de él. La cita viene de un lector, que
 * puede haber cambiado los saltos de línea o las mayúsculas: se busca palabra por palabra.
 */
export function ubicar(texto: string, cita: string): [antes: string, cita: string, despues: string] | null {
  const palabras = cita.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return null;
  const patron = palabras.map((palabra) => palabra.replace(ESPECIALES, "\\$&")).join("\\s+");
  const hallada = new RegExp(patron, "iu").exec(texto);
  if (!hallada) return null;
  const fin = hallada.index + hallada[0].length;
  return [texto.slice(0, hallada.index), hallada[0], texto.slice(fin)];
}
