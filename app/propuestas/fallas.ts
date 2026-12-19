export const FALLAS = {
  no_se_puede: "Esa propuesta no existe, ya está decidida o no la puedes decidir.",
  falta_motivo: "Para rechazar una propuesta escribe el motivo, con al menos 15 letras.",
} as const;
export type Falla = keyof typeof FALLAS;
