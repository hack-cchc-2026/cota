/** Lo que hay en la carpeta en este momento, contado por persona. */
export type Cuenta = {
  /** El agente todavía está leyendo los archivos. */
  leyendo: boolean;
  leidos: number;
  archivos: number;
  personas: number;
  /** Encontrados en la carpeta y que el contratista todavía no agrega a su gente. */
  nuevos: number;
  revisando: number;
  pueden: number;
  porArreglar: number;
  urgentes: number;
};

const y = (partes: string[]) => (partes.length <= 1 ? (partes[0] ?? "") : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`);
const n = (cuantos: number, uno: string, varios: string) => `${cuantos} ${cuantos === 1 ? uno : varios}`;

/** Una frase que se puede leer en voz alta: cuántas personas hay y cómo va cada grupo. */
export function resumenDeCarpeta(c: Cuenta): string {
  const personas = n(c.personas, "trabajador", "trabajadores");
  if (c.leyendo) {
    const van = c.personas > 0 ? ` ${c.personas === 1 ? "Va" : "Van"} ${personas}.` : "";
    return `Leí ${c.leidos} de ${n(c.archivos, "archivo", "archivos")}.${van}`;
  }
  if (c.personas === 0) return `Leí ${n(c.archivos, "archivo", "archivos")} y no encontré a nadie de tu gente.`;
  if (c.nuevos === c.personas) {
    return c.personas === 1
      ? "1 trabajador nuevo. Agrégalo a tu gente y reviso su legajo."
      : `${c.personas} trabajadores nuevos. Agrégalos a tu gente y reviso el legajo de cada uno.`;
  }
  const partes = [
    c.pueden > 0 && n(c.pueden, "puede entrar", "pueden entrar"),
    c.porArreglar > 0 &&
      `${n(c.porArreglar, "tiene algo por arreglar", "tienen algo por arreglar")}${c.urgentes > 0 ? ` (${n(c.urgentes, "urgente", "urgentes")})` : ""}`,
    c.revisando > 0 && `a ${c.revisando} ${c.revisando === 1 ? "lo estoy revisando" : "los estoy revisando"}`,
    c.nuevos > 0 && n(c.nuevos, "no está en tu lista", "no están en tu lista"),
  ].filter((parte): parte is string => Boolean(parte));
  return `${personas}: ${y(partes)}.`;
}
