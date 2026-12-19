import type { EstadoIngreso, EstadoVeredicto, Rol } from "@/prisma/generated/enums";

/**
 * Lo que el estado de un trabajador significa hoy para entrar a la obra. Las pantallas
 * ordenan y nombran a la gente por esto, no por el veredicto a secas: quien mira necesita
 * saber qué pasa con cada uno y a quién le toca moverse.
 */
export type Consecuencia =
  | "no_entra"
  | "falta"
  | "por_aprobar"
  | "en_revision"
  | "sin_documentos"
  | "en_obra"
  | "rechazado";

type Situacion = {
  veredicto: EstadoVeredicto | null;
  ingreso: EstadoIngreso;
  enRevision: boolean;
  documentos: unknown[];
};

export function consecuenciaDe({ veredicto, ingreso, enRevision, documentos }: Situacion): Consecuencia {
  if (documentos.length === 0) return "sin_documentos";
  if (enRevision || !veredicto) return "en_revision";
  if (ingreso === "aprobado") return "en_obra";
  if (ingreso === "rechazado") return "rechazado";
  if (veredicto === "apto") return "por_aprobar";
  return veredicto === "no_apto" ? "no_entra" : "falta";
}

type Textos = {
  /** De un trabajador: «No puede entrar». */
  nombre: string;
  /** Del grupo: «No pueden entrar». */
  titulo: string;
  punto: string;
  /** El relleno de su tramo en la barra de la obra. */
  barra: string;
  /** Qué sigue y a quién le toca, dicho para quien mira. */
  sigue: (rol: Rol, varios: boolean) => string;
};

const deContratista = (rol: Rol) => rol === "contratista";

export const CONSECUENCIA: Record<Consecuencia, Textos> = {
  no_entra: {
    nombre: "No puede entrar",
    titulo: "No pueden entrar",
    punto: "bg-mal",
    barra: "bg-mal",
    sigue: (rol, varios) =>
      `${varios ? "Tienen" : "Tiene"} un problema que impide el ingreso. ${
        deContratista(rol) ? "Te toca corregirlo." : "Le toca corregirlo al contratista."
      }`,
  },
  falta: {
    nombre: "Le falta algo para entrar",
    titulo: "Les falta algo para entrar",
    punto: "bg-ojo",
    barra: "bg-ojo",
    sigue: (rol, varios) =>
      `No ${varios ? "entran" : "entra"} hasta que ${deContratista(rol) ? "completes" : "el contratista complete"} lo que falta.`,
  },
  por_aprobar: {
    nombre: "Listo para entrar",
    titulo: "Listos para entrar",
    punto: "border-[1.5px] border-bien",
    barra: "bg-bien/45",
    sigue: (rol, varios) =>
      `${varios ? "Tienen" : "Tiene"} sus documentos revisados y sin observaciones. ${
        rol === "administrativo_obra"
          ? "Falta tu aprobación."
          : rol === "contratista"
            ? "Falta que la constructora apruebe el ingreso."
            : "Falta que el administrativo de obra apruebe el ingreso."
      }`,
  },
  en_revision: {
    nombre: "En revisión",
    titulo: "En revisión",
    punto: "border-[1.5px] border-texto-tenue border-r-transparent",
    barra: "bg-texto-tenue",
    sigue: () => "El agente está leyendo los documentos. El resultado aparece aquí cuando termine.",
  },
  sin_documentos: {
    nombre: "Sin documentos",
    titulo: "Sin documentos",
    punto: "border-[1.5px] border-borde-fuerte",
    barra: "bg-borde-fuerte",
    sigue: (rol) =>
      deContratista(rol)
        ? "Todavía no cargas su contrato ni sus papeles."
        : "El contratista todavía no carga su contrato ni sus papeles.",
  },
  en_obra: {
    nombre: "Puede entrar",
    titulo: "Pueden entrar",
    punto: "bg-bien",
    barra: "bg-bien",
    sigue: (_rol, varios) => `${varios ? "Tienen" : "Tiene"} el ingreso aprobado.`,
  },
  rechazado: {
    nombre: "Ingreso rechazado",
    titulo: "Ingreso rechazado",
    punto: "border-[1.5px] border-mal",
    barra: "bg-mal/40",
    sigue: () => "Una persona de la constructora rechazó el ingreso.",
  },
};

// Cada rol ve primero lo que le toca a él.
export const ORDEN: Record<Rol, Consecuencia[]> = {
  administrador_obra: ["no_entra", "falta", "por_aprobar", "en_revision", "sin_documentos", "rechazado", "en_obra"],
  administrativo_obra: ["por_aprobar", "no_entra", "falta", "en_revision", "sin_documentos", "rechazado", "en_obra"],
  contratista: ["no_entra", "falta", "sin_documentos", "en_revision", "por_aprobar", "rechazado", "en_obra"],
  portero: ["no_entra", "en_obra", "por_aprobar", "en_revision", "falta", "sin_documentos", "rechazado"],
};

// De listo a pendiente a sin nada: el orden en que se lee la barra de la obra.
export const EN_LA_BARRA: Consecuencia[] = ["en_obra", "por_aprobar", "en_revision", "falta", "no_entra", "rechazado", "sin_documentos"];

export const esConsecuencia = (clave: unknown): clave is Consecuencia =>
  typeof clave === "string" && clave in CONSECUENCIA;

/**
 * Hay documentos nuevos y la última revisión no terminó. No es «en revisión»: nadie los está
 * leyendo hasta que alguien pida intentarlo de nuevo.
 */
export const REVISION_DETENIDA: Textos = {
  nombre: "Revisión detenida",
  titulo: "Revisión detenida",
  punto: "bg-mal",
  barra: "bg-mal",
  sigue: (rol) =>
    `El agente no terminó de revisar los documentos nuevos. Quedaron guardados: no hace falta subirlos otra vez.${
      deContratista(rol) ? "" : " Se le puede pedir que lo intente de nuevo."
    }`,
};
