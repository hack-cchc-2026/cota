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

/**
 * Parte un texto en trozos, algunos marcados. Las marcas se ubican en el orden en que vienen:
 * si una se cruza con otra ya puesta, se salta.
 */
export function partir<T extends { texto: string }>(texto: string, marcas: T[]): { texto: string; marca: T | null }[] {
  const rangos: { inicio: number; fin: number; marca: T }[] = [];
  for (const marca of marcas) {
    const partes = ubicar(texto, marca.texto);
    if (!partes) continue;
    const inicio = partes[0].length;
    const fin = inicio + partes[1].length;
    if (rangos.some((rango) => inicio < rango.fin && fin > rango.inicio)) continue;
    rangos.push({ inicio, fin, marca });
  }
  rangos.sort((a, b) => a.inicio - b.inicio);
  const trozos: { texto: string; marca: T | null }[] = [];
  let desde = 0;
  for (const { inicio, fin, marca } of rangos) {
    if (inicio > desde) trozos.push({ texto: texto.slice(desde, inicio), marca: null });
    trozos.push({ texto: texto.slice(inicio, fin), marca });
    desde = fin;
  }
  if (desde < texto.length) trozos.push({ texto: texto.slice(desde), marca: null });
  return trozos;
}
