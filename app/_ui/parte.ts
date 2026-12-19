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
