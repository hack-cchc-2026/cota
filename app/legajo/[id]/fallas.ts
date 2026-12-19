export const FALLAS = {
  no_se_puede: "Eso ya no se puede hacer: el legajo cambió. Revisa cómo quedó.",
  falta_motivo: "Escribe por qué, con al menos una frase. Queda como criterio de la obra.",
  no_es_borrador: "Ese documento no es un borrador por enviar: ya se envió o no lo redactó el agente.",
  faltan_espacios: "El borrador todavía tiene espacios por llenar. Complétalo antes de enviarlo a firma.",
  texto_corto: "El texto quedó demasiado corto para ser el documento. No se guardó.",
  falta_por_que: "Escribe por qué ya no entra, con al menos una frase. Lo ve el contratista.",
  mismo_veredicto: "Ese ya es el veredicto. Elige otro para corregirlo.",
} as const;
export type Falla = keyof typeof FALLAS;

/** Un borrador trae líneas en blanco donde el agente no sabe el dato: el sueldo, una fecha, quién firma. */
export const tieneEspacios = (texto: string) => /_{3,}/.test(texto);
