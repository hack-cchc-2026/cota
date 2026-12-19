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

/** Los lectores copian la faena y la función como vienen en el contrato, muchas veces en minúscula. */
export const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const corta = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Para las columnas que guardan solo el día, sin hora. */
export const fechaCorta = (fecha: Date | null) => (fecha ? corta.format(fecha) : "sin fecha");

/** «15326748-0» → «15.326.748-0». */
export function rutConPuntos(rut: string | null): string {
  if (!rut) return "Sin RUT";
  const [numero, verificador] = rut.split("-");
  return `${Number(numero).toLocaleString("es-CL")}-${verificador}`;
}

const conHora = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});

/** Un momento, en la hora de Chile. */
export const momentoCorto = (momento: Date) => conHora.format(momento);

const NOMBRE_DE_CAMPO: Record<string, string> = {
  empleador_nombre: "Empleador",
  empleador_rut: "RUT del empleador",
  trabajador_nombre: "Trabajador",
  trabajador_rut: "RUT del trabajador",
  funcion: "Función",
  lugar: "Lugar de trabajo",
  fecha_documento: "Fecha del documento",
  fecha_inicio: "Inicio",
  fecha_termino: "Término",
  plazo: "Plazo",
  remuneracion: "Sueldo base",
  forma_pago: "Forma de pago",
  jornada: "Jornada",
  contenido: "Contenido",
  mandante_nombre: "Mandante",
  mandante_rut: "RUT del mandante",
  contratista_nombre: "Contratista",
  contratista_rut: "RUT del contratista",
  obra: "Obra",
  direccion_obra: "Dirección de la obra",
  faena: "Faena",
  condiciones_pago: "Condiciones de pago",
  horario_obra: "Horario de la obra",
};

const NOMBRE_DE_REGLA: Record<string, string> = {
  tiene_contrato: "Contrato de trabajo",
  contrato_completo: "Contrato completo",
  rut_valido: "RUT",
  mismo_trabajador: "Mismo trabajador en todos los documentos",
  empleador_es_contratista: "Empleador",
  lugar_es_la_obra: "Lugar de trabajo",
  funcion_cubre_faena: "Función y faena",
  fechas_en_plazo: "Fechas y plazo",
  sueldo_minimo: "Sueldo",
  jornada_en_horario: "Jornada y horario de la obra",
  firmas_presentes: "Firmas",
  legajo_completo: "Papeles del legajo",
};

function legible(codigo: string): string {
  const texto = codigo.replaceAll("_", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export const nombreDeCampo = (campo: string) => NOMBRE_DE_CAMPO[campo] ?? legible(campo);
export const nombreDeRegla = (regla: string) => NOMBRE_DE_REGLA[regla] ?? legible(regla);

/** Los lectores entregan las fechas como AAAA-MM-DD y los montos solo con dígitos. */
export function valorLegible(campo: string, valor: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return fechaCorta(new Date(`${valor}T00:00:00Z`));
  if (campo === "remuneracion" && /^\d+$/.test(valor)) return `$${Number(valor).toLocaleString("es-CL")}`;
  return valor;
}

type ConDocumentos = { veredictoEn: Date | null; documentos: { creadoEn: Date; origen?: string }[] };

/** Hay documentos subidos después del último veredicto: el agente todavía no los revisa. */
export const estaEnRevision = ({ veredictoEn, documentos }: ConDocumentos) =>
  documentos.some(({ creadoEn, origen }) => origen !== "redactado" && (!veredictoEn || creadoEn > veredictoEn));
