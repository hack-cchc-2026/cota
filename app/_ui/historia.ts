/** Algo que ya pasó en el caso. Lo del agente va en primera persona; lo de una persona trae su nombre. */
export type Hecho = { cuando: Date; texto: string; dePersona?: boolean };

/** Lo que pasó, qué espera el caso ahora y qué viene después, para leerlo de arriba hacia abajo. */
export type Historia = {
  hechos: Hecho[];
  /** Un caso cerrado ya no espera nada. */
  ahora: { texto: string; tono: "tuyo" | "espera" | "mal" } | null;
  despues: { cuando: Date | null; rotulo: string; texto: string } | null;
};

/**
 * Los hechos del caso por fecha, del primero al último. Solo sale lo que de verdad pasó: un paso que
 * no hizo falta, como un recordatorio, no aparece vacío. Si lo primero guardado es la respuesta de
 * una persona, antes va cuándo se abrió el caso, para que la historia no empiece por la mitad.
 */
export function hechosDe(caso: { abiertoEn: Date; cerradoEn: Date | null; pasos: Hecho[] }): Hecho[] {
  const hechos = caso.pasos.toSorted((a, b) => a.cuando.getTime() - b.cuando.getTime());
  const [primero] = hechos;
  if (!primero || primero.dePersona) {
    const cuando = primero && primero.cuando < caso.abiertoEn ? primero.cuando : caso.abiertoEn;
    hechos.unshift({ cuando, texto: "Abrí el caso." });
  }
  if (caso.cerradoEn && !/cierro el caso/i.test(hechos.at(-1)!.texto)) hechos.push({ cuando: caso.cerradoEn, texto: "Cerré el caso." });
  return hechos;
}
