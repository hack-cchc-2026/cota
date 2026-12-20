import type { TipoConsentimiento } from "@/prisma/generated/enums";

/**
 * Lo que el trabajador acepta antes de firmar, cada cosa por separado. Son textos provisorios:
 * los definitivos los escribe el área legal en contenido/legal/, y al cambiarlos cambia la
 * versión, que queda guardada con cada aceptación.
 */
export const VERSION_DE_TEXTOS = "provisorio-2026-12-19-legal";

export const CONSENTIMIENTOS: Record<TipoConsentimiento, { titulo: string; parrafos: string[]; aceptar: string }> = {
  firma_electronica: {
    titulo: "Firmar desde el teléfono",
    parrafos: [
      "Puedes firmar tu contrato y tus documentos de ingreso desde tu teléfono. Es una firma electrónica simple: se anota la fecha y la hora, y te llega una copia a tu carpeta y a tu correo personal (no uno de la empresa).",
      "No es obligatorio. Si prefieres firmar en papel, avísale a tu empleador. Puedes cambiar de idea antes de firmar cada documento.",
      "En esta demostración la firma es simulada.",
    ],
    aceptar: "Acepto firmar desde el teléfono",
  },
  privacidad: {
    titulo: "Tus datos",
    parrafos: [
      "Para tu ingreso a la obra se guardan tu nombre, tu RUT, tu teléfono, tu correo y los documentos de tu contrato. Los ve tu empleador. La constructora puede ver los documentos de tu contrato y de tus cotizaciones.",
      "Un programa lee tus documentos y propone un resultado. Lo opera un proveedor externo, que puede estar fuera de Chile. Si puedes entrar a la obra lo decide una persona.",
      "Se anota la fecha, la hora y desde qué dirección y navegador entras. Otros contratistas no ven tus datos.",
    ],
    aceptar: "Entiendo cómo se usan mis datos",
  },
};

/** Listas cortas para la demostración: lo que se elige al contratar. */
export const AFP = ["Capital", "Cuprum", "Habitat", "Modelo", "PlanVital", "ProVida", "Uno"] as const;
export const SALUD = ["Fonasa", "Isapre"] as const;
export const TIPOS_DE_CUENTA = ["Cuenta RUT", "Cuenta vista", "Cuenta corriente", "Cuenta de ahorro"] as const;

export const TIPOS_DE_CONSENTIMIENTO = Object.keys(CONSENTIMIENTOS) as TipoConsentimiento[];
