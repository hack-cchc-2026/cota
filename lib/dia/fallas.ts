import { FALLAS as FALLAS_DE_ARCHIVO } from "@/lib/documentos";

export const FALLAS_DEL_DIA = {
  ...FALLAS_DE_ARCHIVO,
  fecha_invalida: "Ese día no se puede usar. Elige hoy o un día anterior.",
  ya_cerrada: "La ficha de ese día ya está cerrada.",
  sin_nadie: "No marcaste a nadie. Si ese día no vino nadie de tu gente, confírmalo para cerrar la ficha.",
  fuera_de_plazo: "Ese día está fuera del plazo del contrato marco: no corresponde una ficha.",
  no_cerrada: "Esa ficha todavía no está cerrada: márcala y ciérrala.",
  falta_motivo: "Escribe por qué corriges la ficha, en una frase.",
  sin_cambios: "La ficha quedó igual: no hay nada que corregir.",
  dia_de_otro:
    "Una de las personas que marcaste ya figura ese día con otro contratista de la obra. Avisa al administrativo de obra antes de declararla.",
  sin_marcas: "No llegó ninguna marca.",
  no_conectada: "El sistema de asistencia de esta obra no está conectado.",
  nadie_habilitado: "No hay nadie con ingreso aprobado para simular sus marcas.",
  ya_hay_marcas: "Ese día ya tiene las marcas que mandó el sistema de asistencia. Una simulación no las reemplaza.",
  sin_archivo: "Elige la foto o el archivo de la asistencia.",
  falta_respuesta: "Escribe la respuesta al trabajador, con al menos una frase.",
  sin_reclamo: "Ese día no tiene un reclamo por responder.",
  hoja_con_marcas: "Esa hoja ya dejó marcas en el día: no se puede quitar.",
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
