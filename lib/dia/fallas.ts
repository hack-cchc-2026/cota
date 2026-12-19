import { FALLAS as FALLAS_DE_ARCHIVO } from "@/lib/documentos";

export const FALLAS_DEL_DIA = {
  ...FALLAS_DE_ARCHIVO,
  fecha_invalida: "Ese día no se puede usar. Elige hoy o un día anterior.",
  ya_cerrada: "La ficha de ese día ya está cerrada.",
  sin_nadie: "No marcaste a nadie. Si ese día no vino nadie de tu gente, confírmalo para cerrar la ficha.",
  fuera_de_plazo: "Ese día está fuera del plazo del contrato marco: no corresponde una ficha.",
  sin_archivo: "Elige la foto o el archivo de la asistencia.",
} as const;
export type FallaDelDia = keyof typeof FALLAS_DEL_DIA;

/** Un pedido del día que no se puede cumplir, con el motivo que se le muestra a la persona. */
export class RechazoDelDia extends Error {
  constructor(public falla: FallaDelDia) {
    super(FALLAS_DEL_DIA[falla]);
  }
}

export const mensajeDeFalla = (falla: unknown): string | null =>
  typeof falla === "string" && falla in FALLAS_DEL_DIA ? FALLAS_DEL_DIA[falla as FallaDelDia] : null;
