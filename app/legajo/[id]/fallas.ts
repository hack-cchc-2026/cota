export const FALLAS = {
  no_se_puede: "Eso ya no se puede hacer: el legajo cambió. Revisa cómo quedó.",
  falta_motivo: "Escribe por qué, con al menos una frase. Queda como criterio de la obra.",
  no_es_borrador: "Ese documento no es un borrador por enviar: ya se envió o no lo redactó el agente.",
  mismo_veredicto: "Ese ya es el veredicto. Elige otro para corregirlo.",
} as const;
export type Falla = keyof typeof FALLAS;
