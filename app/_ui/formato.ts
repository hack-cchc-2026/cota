import type { EstadoIngreso, EstadoVeredicto, Rol } from "@/prisma/generated/enums";

export const NOMBRE_DE_ROL: Record<Rol, string> = {
  administrador_obra: "Administrador de obra",
  administrativo_obra: "Administrativo de obra",
  contratista: "Contratista",
};

export const NOMBRE_DE_VEREDICTO: Record<EstadoVeredicto, string> = {
  apto: "Apto",
  observado: "Observado",
  no_apto: "No apto",
};

export const NOMBRE_DE_INGRESO: Record<EstadoIngreso, string> = {
  pendiente: "Por aprobar",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
};

const corta = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Para las columnas que guardan solo el día, sin hora. */
export const fechaCorta = (fecha: Date | null) => (fecha ? corta.format(fecha) : "sin fecha");

/** «15326748-0» → «15.326.748-0». */
export function rutConPuntos(rut: string | null): string {
  if (!rut) return "Sin RUT";
  const [numero, verificador] = rut.split("-");
  return `${Number(numero).toLocaleString("es-CL")}-${verificador}`;
}
