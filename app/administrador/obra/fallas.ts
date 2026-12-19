export const FALLAS = {
  falta_nombre: "Escribe el nombre de la obra.",
  ya_existe: "Ya tienes una obra con ese nombre.",
  no_se_puede: "No puedes crear obras.",
} as const;
export type Falla = keyof typeof FALLAS;
