export const FALLAS = {
  no_existe: "Esa obra no existe o no es tuya.",
  falta_razon_social: "Escribe la razón social del contratista.",
  rut_invalido: "El RUT de la empresa no es válido. Revisa el número y el dígito verificador.",
  no_es_contratista: "Ese RUT es de una constructora que ya usa la plataforma, no de un contratista.",
  falta_nombre: "Escribe el nombre completo de la persona que va a entrar por el contratista.",
  correo_invalido: "El correo no es válido.",
  correo_en_uso: "Ese correo ya lo usa una persona de otra empresa.",
  contratista_existente:
    "Ese contratista ya usa la plataforma. Escribe el correo de la persona que ya entra por él: solo el contratista puede sumar gente a su empresa.",
  ya_esta: "Ese contratista ya está en la obra y todavía no tiene su contrato marco. Súbelo desde la lista de contratistas.",
} as const;
export type Falla = keyof typeof FALLAS;
