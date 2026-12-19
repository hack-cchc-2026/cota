import type { TipoConsentimiento } from "@/prisma/generated/enums";

/**
 * Lo que el trabajador acepta antes de firmar, cada cosa por separado. Son textos provisorios:
 * los definitivos los escribe el área legal en contenido/legal/, y al cambiarlos cambia la
 * versión, que queda guardada con cada aceptación.
 */
export const VERSION_DE_TEXTOS = "provisorio-2026-12-19";

export const CONSENTIMIENTOS: Record<TipoConsentimiento, { titulo: string; parrafos: string[]; aceptar: string }> = {
  firma_electronica: {
    titulo: "Firmar desde el teléfono",
    parrafos: [
      "Puedes firmar tu contrato y tus documentos desde aquí, sin papel. Si aceptas, cada documento que firmes queda guardado con la fecha y la hora, y recibes una copia en tu carpeta y en tu correo.",
      "No es obligatorio. Si prefieres firmar en papel, díselo a tu empleador: vale lo mismo y no cambia nada de tu trabajo.",
    ],
    aceptar: "Acepto firmar desde el teléfono",
  },
  privacidad: {
    titulo: "Tus datos",
    parrafos: [
      "Para tu ingreso a la obra se guardan tu nombre, tu RUT, tu teléfono, tu correo y los documentos de tu contrato. Los ve tu empleador. La constructora ve solo los documentos laborales que necesita para comprobar que tu contrato está en regla.",
      "Otros contratistas no ven nada tuyo. Puedes pedir que se corrija un dato equivocado.",
    ],
    aceptar: "Entiendo cómo se usan mis datos",
  },
};

/** Listas cortas para la demostración: lo que se elige al contratar. */
export const AFP = ["Capital", "Cuprum", "Habitat", "Modelo", "PlanVital", "ProVida", "Uno"] as const;
export const SALUD = ["Fonasa", "Isapre"] as const;
export const TIPOS_DE_CUENTA = ["Cuenta RUT", "Cuenta vista", "Cuenta corriente", "Cuenta de ahorro"] as const;

export const TIPOS_DE_CONSENTIMIENTO = Object.keys(CONSENTIMIENTOS) as TipoConsentimiento[];
