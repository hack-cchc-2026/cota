export const FALLAS = {
  no_se_puede: "Esa propuesta no existe, ya está decidida o no la puedes decidir.",
  falta_motivo: "Para rechazar una propuesta escribe el motivo, con al menos 15 letras.",
  monto_invalido: "El monto tiene que ser un número de pesos mayor que cero, sin decimales.",
  sin_respaldo: "Ese monto no tiene respaldo suficiente en la ley, el contrato y los papeles. Mira qué falta en «Respaldo del monto».",
  falta_motivo_del_monto: "Cambiaste el monto que propuso el agente: escribe por qué, con al menos 15 letras.",
} as const;
export type Falla = keyof typeof FALLAS;
