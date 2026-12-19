export const FALLAS_DE_LA_CARPETA = {
  no_existe: "Eso no existe o no es tuyo.",
  rut_invalido: "El RUT no es válido. Revisa el número y el dígito verificador.",
  rut_repetido: "Tu empleador ya tiene a otra persona con ese RUT. Avísale para que lo revise.",
  falta_contacto: "Escribe tu teléfono o tu correo, para poder avisarte.",
  correo_invalido: "Ese correo no parece válido. Revísalo.",
  falta_aceptar: "Para firmar desde el teléfono primero tienes que aceptarlo.",
  ya_firmado: "Ese documento ya lo firmaste.",
  aun_no: "Estos datos se piden cuando tu empleador acepta tu solicitud.",
  falta_prevision: "Elige tu AFP y tu sistema de salud.",
  cuenta_invalida: "El número de cuenta lleva solo números, entre 4 y 20.",
  falta_comentario: "Cuéntanos en una frase qué no calza.",
  dia_invalido: "Elige un día de los últimos dos meses, hasta hoy, en que tu empleador haya tenido contrato con la obra.",
  dia_ya_registrado: "Ese día sí aparece en tu lista. Búscalo más abajo y, si algo no calza, dilo ahí.",
} as const;
export type FallaDeLaCarpeta = keyof typeof FALLAS_DE_LA_CARPETA;

export class RechazoDeLaCarpeta extends Error {
  constructor(public falla: FallaDeLaCarpeta) {
    super(FALLAS_DE_LA_CARPETA[falla]);
  }
}

export const mensajeDeFalla = (falla: unknown): string | null =>
  typeof falla === "string" && falla in FALLAS_DE_LA_CARPETA
    ? FALLAS_DE_LA_CARPETA[falla as FallaDeLaCarpeta]
    : null;
