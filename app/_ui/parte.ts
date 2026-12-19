/** Cuántas cosas trae el parte, vistas por quien lo lee. */
export type CuentaDelParte = {
  /** Casos que se cerraron hoy. */
  resueltas: number;
  /** Casos cuya propuesta le toca aprobar a quien lee. */
  tuyas: number;
  /** Si todas las que esperan a quien lee traen el documento redactado. */
  conDocumento: boolean;
  /** Casos que esperan la aprobación de la otra parte, y cómo se llama esa parte. */
  deOtraParte: number;
  laOtraParte: string;
  escaladas: number;
  /** Casos que el agente sigue sin necesitar a nadie por ahora. */
  enMarcha: number;
  obra: string | null;
  esConstructora: boolean;
};

const una = (n: number, singular: string, plural: string) => (n === 1 ? `una ${singular}` : `${n} ${plural}`);

/**
 * El parte en una frase y en la voz del agente: «Hoy hay 3 cosas: una ya se resolvió; una necesita
 * tu aprobación; una la sigo yo». Sale de contar los casos, así que siempre calza con la lista.
 */
export function resumenDelParte(cuenta: CuentaDelParte): string {
  const total = cuenta.resueltas + cuenta.tuyas + cuenta.deOtraParte + cuenta.escaladas + cuenta.enMarcha;
  if (total === 0) return "";
  const partes = [
    cuenta.resueltas > 0 && una(cuenta.resueltas, "ya se resolvió", "ya se resolvieron"),
    cuenta.tuyas > 0 &&
      una(cuenta.tuyas, "necesita tu aprobación", "necesitan tu aprobación") + (cuenta.conDocumento ? ", con el documento ya redactado" : ""),
    cuenta.escaladas > 0 &&
      (cuenta.esConstructora
        ? una(cuenta.escaladas, "necesita que intervengas", "necesitan que intervengas")
        : una(cuenta.escaladas, "pasó al administrador de obra", "pasaron al administrador de obra")),
    cuenta.deOtraParte > 0 &&
      una(cuenta.deOtraParte, `espera la aprobación de ${cuenta.laOtraParte}`, `esperan la aprobación de ${cuenta.laOtraParte}`),
    cuenta.enMarcha > 0 && una(cuenta.enMarcha, "la sigo yo", "las sigo yo"),
  ].filter(Boolean);
  return `Hoy hay ${total === 1 ? "una cosa" : `${total} cosas`}${cuenta.obra ? ` en ${cuenta.obra}` : ""}: ${partes.join("; ")}.`;
}

/**
 * Lo que se mira de un caso para ponerlo en su lugar del día. `orden` lo escribe el agente con
 * el parte de cada mañana; un caso abierto después del último parte todavía no lo tiene.
 */
export type ParaOrdenar = { orden?: number | null; plazo: Date | null; escalado: boolean; decide: boolean };

const sinPlazo = Number.POSITIVE_INFINITY;
const peso = ({ escalado, decide }: ParaOrdenar) => (escalado ? 0 : decide ? 1 : 2);

/**
 * El día ordenado por consecuencia. Manda el orden del agente; lo que todavía no lo tiene va al
 * final, primero lo que vence antes y, con el mismo plazo, lo escalado, después lo que espera a
 * quien lee y al final lo que el agente sigue solo.
 */
export function ordenDelDia<T extends ParaOrdenar>(casos: T[]): T[] {
  return [...casos].sort(
    (a, b) =>
      Math.sign((a.orden ?? sinPlazo) - (b.orden ?? sinPlazo)) ||
      Math.sign((a.plazo?.getTime() ?? sinPlazo) - (b.plazo?.getTime() ?? sinPlazo)) ||
      peso(a) - peso(b),
  );
}

/** Por qué el primer caso va primero, en la voz del agente. Con un solo caso no hace falta decirlo. */
export function porQueVaPrimero(primero: ParaOrdenar, cuantos: number, fecha: (plazo: Date) => string): string | null {
  if (cuantos < 2) return null;
  if (primero.plazo) return `Va primero porque es lo que vence antes: el ${fecha(primero.plazo)}.`;
  if (primero.escalado) return "Va primero porque ya se escaló.";
  if (primero.decide) return "Va primero porque espera tu decisión.";
  return null;
}

/**
 * Un texto que enumera «1) … 2) … 3) …» se lee mejor como lista: lo que va antes, los puntos
 * y lo que va después. Devuelve null si el texto no enumera.
 */
export function enPuntos(texto: string): { antes: string; puntos: string[]; despues: string } | null {
  const numeros = [...texto.matchAll(/(?<!\S)(\d{1,2})\)\s/g)].map(([, numero]) => Number(numero));
  if (numeros.length < 2 || numeros.some((numero, i) => numero !== i + 1)) return null;
  const [antes, ...puntos] = texto.split(/\s*(?<!\S)\d{1,2}\)\s+/);
  const ultimo = puntos.pop()!;
  // El último punto termina en su primera frase; lo demás es el cierre del texto.
  const corte = ultimo.search(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«])/);
  return {
    antes: antes!.trim(),
    puntos: [...puntos, corte === -1 ? ultimo : ultimo.slice(0, corte)].map((punto) => punto.trim()),
    despues: corte === -1 ? "" : ultimo.slice(corte).trim(),
  };
}
