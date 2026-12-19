/** La propuesta en una línea, para una lista: quién la propone, si no es el agente. */
export function propuestaEnUnaLinea(texto: string): string {
  const mediada = deMediacion(texto);
  return mediada ? `Propone ${mediada.quienPropone}: ${mediada.propuesta}` : `Propongo: ${texto}`;
}

/** Una propuesta que viene de la otra parte, pasada por el agente con su opinión. */
export type Mediada = { propuesta: string; quienPropone: string; opinion: string; citas: string[] };

// Las citas van al final de la opinión, entre paréntesis y separadas por punto y coma.
function separarCitas(texto: string): { opinion: string; citas: string[] } {
  const limpio = texto.trim().replace(/\.$/, "");
  if (!limpio.endsWith(")")) return { opinion: texto.trim(), citas: [] };
  let nivel = 0;
  for (let i = limpio.length - 1; i >= 0; i--) {
    if (limpio[i] === ")") nivel++;
    if (limpio[i] === "(" && --nivel === 0) {
      const opinion = limpio.slice(0, i).trim();
      const citas = limpio
        .slice(i + 1, -1)
        .split(/;\s+(?=[^;:]+:\s)/)
        .map((cita) => cita.trim())
        .filter(Boolean);
      return { opinion: /[.!?]$/.test(opinion) ? opinion : `${opinion}.`, citas };
    }
  }
  return { opinion: texto.trim(), citas: [] };
}

/**
 * El agente deja una contrapropuesta como «<qué se propone>. Lo propone <quién>. Mi opinión:
 * <opinión> (<fuente>: <cita>)». Se separa para mostrar aparte lo que propone la otra parte y lo
 * que opina el agente. Devuelve null si el texto no viene de una mediación.
 */
export function deMediacion(texto: string): Mediada | null {
  const partes = texto.match(/^([\s\S]+?)\.\s+Lo propone (.+?)\.\s+Mi opinión:\s*([\s\S]+)$/);
  if (!partes) return null;
  const [, propuesta, quienPropone, resto] = partes;
  return { propuesta: `${propuesta!.trim()}.`, quienPropone: quienPropone!.trim(), ...separarCitas(resto!) };
}
