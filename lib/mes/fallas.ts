import { FALLAS as FALLAS_DE_ARCHIVO } from "@/lib/documentos";

export const FALLAS_DEL_MES = {
  ...FALLAS_DE_ARCHIVO,
  periodo_invalido: "Ese mes no se puede cerrar todavía. Elige un mes que ya terminó.",
} as const;
export type FallaDelMes = keyof typeof FALLAS_DEL_MES;

/** Un pedido del cierre que no se puede cumplir, con el motivo que se le muestra a la persona. */
export class RechazoDelMes extends Error {
  constructor(public falla: FallaDelMes) {
    super(FALLAS_DEL_MES[falla]);
  }
}

export const mensajeDeFalla = (falla: unknown): string | null =>
  typeof falla === "string" && falla in FALLAS_DEL_MES ? FALLAS_DEL_MES[falla as FallaDelMes] : null;
