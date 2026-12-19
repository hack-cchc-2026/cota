import type { EstadoIngreso, EstadoVeredicto, Rol } from "@/prisma/generated/enums";

export const NOMBRE_DE_ROL: Record<Rol, string> = {
  administrador_obra: "Administrador de obra",
  administrativo_obra: "Administrativo de obra",
  contratista: "Contratista",
  portero: "Portería",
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

/** «1 trabajador», «3 trabajadores». */
export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Los lectores copian la faena y la función como vienen en el contrato, muchas veces en minúscula. */
export const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const sinPunto = (frase: string) => frase.trim().replace(/\.$/, "");

/**
 * Varias frases que empiezan igual se dicen una sola vez: «Falta en el legajo: A» y «Falta en
 * el legajo: B» quedan «Falta en el legajo: A y B». Si no empiezan igual, o si además terminan
 * igual (lo mismo pasó dos veces), se dice la primera y cuántas más hay.
 */
export function juntar(frases: string[]): string {
  const limpias = frases.map(sinPunto).filter(Boolean);
  if (limpias.length <= 1) return limpias[0] ? `${limpias[0]}.` : "";
  const palabras = limpias.map((frase) => frase.split(" "));
  const primera = palabras[0]!;
  let comunes = 0;
  while (palabras.every((lista) => lista.length > comunes + 1 && lista[comunes] === primera[comunes])) comunes += 1;
  const repetidas = palabras.every((lista) => lista.length > comunes + 2 && lista.slice(-2).join(" ") === primera.slice(-2).join(" "));
  if (comunes < 2 || repetidas) return `${limpias[0]}. Y ${limpias.length - 1} más.`;
  const colas = palabras.map((lista) => lista.slice(comunes).join(" "));
  return `${primera.slice(0, comunes).join(" ")} ${colas.slice(0, -1).join(", ")} y ${colas.at(-1)}.`;
}

/**
 * Lo que falla, dicho corto para una fila de lista: la primera frase, sin el nombre de la
 * persona y sin la parte que dice lo que sí está bien («El contrato calza, pero…»). El texto
 * completo queda en la carpeta del trabajador.
 */
export function resumirFalta(descripcion: string, nombre = ""): string {
  let texto = descripcion.trim().split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ«])/)[0] ?? "";
  const pero = texto.lastIndexOf(", pero ");
  if (pero > 0) texto = texto.slice(pero + ", pero ".length);
  if (nombre && texto.startsWith(nombre)) {
    texto = texto.slice(nombre.length).replace(/^, RUT [\dkK.-]+,?/, "").trim();
  }
  return conMayuscula(texto);
}

const UN_DIA = 86_400_000;

/** Hace cuánto pasó algo, contado en días: para decir desde cuándo alguien está detenido. */
export function haceDias(desde: Date | number): string {
  const dias = Math.floor((Date.now() - new Date(desde).getTime()) / UN_DIA);
  return dias <= 0 ? "Desde hoy" : dias === 1 ? "Hace 1 día" : `Hace ${dias} días`;
}

const corta = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Para las columnas que guardan solo el día, sin hora. */
export const fechaCorta = (fecha: Date | null) => (fecha ? corta.format(fecha) : "sin fecha");

const diaYMes = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", timeZone: "America/Santiago" });

/** El día en que pasó algo, visto desde Chile y sin el año: para una línea de tiempo. */
export const diaCorto = (momento: Date) => diaYMes.format(momento);

/** «15326748-0» → «15.326.748-0». */
export function rutConPuntos(rut: string | null): string {
  if (!rut) return "Sin RUT";
  const [numero, verificador] = rut.replaceAll(".", "").split("-");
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

const diaLargo = new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santiago" });

/** «sábado 19 de diciembre»: el día de hoy en Chile, no el del servidor. */
export const hoyEnChile = () => diaLargo.format(new Date()).replace(",", "");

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
  alcance_faena: "Alcance de la faena",
  incluye_precio: "Qué incluye el precio",
  entrega_terreno: "Entrega de terreno",
  monto: "Monto",
  modalidad: "Modalidad",
  anticipo: "Anticipo",
  documentos_estado_pago: "Documentos para el estado de pago",
  retenciones: "Retenciones",
  multas: "Multas",
  termino_anticipado: "Término anticipado",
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
