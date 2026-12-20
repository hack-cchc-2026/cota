export const FALLAS_DE_CASO = {
  no_existe: "Ese caso no existe o no está a tu cargo.",
  ya_decidido: "Ese caso ya no espera una respuesta.",
  no_te_toca: "Esa propuesta la decide la otra parte.",
  falta_motivo: "Escribe por qué la rechazas, en una frase.",
  no_es_borrador: "El documento de la propuesta ya se envió a firma o no es un borrador.",
  parte_en_curso: "Ya hay un parte en preparación. Tarda unos minutos.",
  falta_observacion: "Escribe la observación, con al menos una frase.",
  caso_cerrado: "Ese caso ya está cerrado.",
  falta_causal: "Elige la causal.",
  fecha_de_termino: "Escribe la fecha en que terminaría el contrato. No puede ser un día que ya pasó.",
  faltan_hechos: "Cuenta qué pasó, con al menos una frase.",
  revision_en_curso: "Ya estoy revisando esa desvinculación. Tarda un par de minutos.",
  no_se_puede_adelantar: "Solo el administrador de obra puede adelantar un día, en una obra a su cargo.",
  faltan_espacios: "El borrador tiene espacios por llenar. Complétalo en el legajo antes de aprobar.",
} as const;
export type FallaDeCaso = keyof typeof FALLAS_DE_CASO;

export const mensajeDeFalla = (falla: unknown): string | null =>
  typeof falla === "string" && falla in FALLAS_DE_CASO ? FALLAS_DE_CASO[falla as FallaDeCaso] : null;
