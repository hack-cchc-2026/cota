import { randomUUID } from "node:crypto";
import { borrar, guardar, reconocer } from "@/lib/almacen";
import { pareceExcel, textoDeExcel } from "@/lib/excel";
import { contieneFrase, normalizar, PAPELES_EXIGIDOS, pareceAntecedentes } from "@/lib/reglas";
import type { TipoDocumento } from "@/prisma/generated/enums";

export const MAXIMO_POR_ARCHIVO = 10 * 1024 * 1024;
export const FORMATOS_ACEPTADOS = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.xlsx";

/** Código de un papel del legajo, a partir de su nombre. La lista la define lib/reglas. */
export function codigoDePapel(nombre: string): string | null {
  const papel = PAPELES_EXIGIDOS.find(({ formas }) => formas.some((forma) => contieneFrase(nombre, forma)));
  return papel ? normalizar(papel.formas[0]!).toLowerCase().replaceAll(" ", "_") : null;
}

export const FALLAS = {
  sin_archivos: "Elige al menos un archivo.",
  sin_contrato: "Falta el contrato de trabajo.",
  archivo_grande: "Un archivo pesa más de 10 MB. Súbelo más liviano.",
  formato: "Un archivo no se puede leer. Sube un PDF, una foto JPG, PNG o WebP, o una planilla Excel (.xlsx) o CSV.",
  falta_nombre: "Escribe el nombre completo del trabajador.",
  rut_invalido: "El RUT no es válido. Revisa el número y el dígito verificador.",
  no_existe: "Eso no existe o no lo puedes ver.",
  falta_motivo: "Escribe por qué no sigue, con al menos una frase. El trabajador lo va a leer.",
  ya_respondida: "Esa solicitud ya se respondió o todavía no llega.",
  antecedentes:
    "Uno de los archivos parece un certificado de antecedentes. No es un documento de ingreso y no se recibe. Quítelo del envío y suba el resto.",
  ya_invitado: "Ya tienes a alguien con ese nombre esperando su enlace. Revisa la lista.",
} as const;
export type Falla = keyof typeof FALLAS;

/** Un pedido que no se puede cumplir, con el motivo que se le muestra a la persona. */
export class Rechazo extends Error {
  constructor(public falla: Falla) {
    super(FALLAS[falla]);
  }
}

/** El certificado de antecedentes no se pide ni se guarda: se rechaza antes de abrir el archivo. */
export function rechazarAntecedentes(archivos: File[]) {
  if (archivos.some((archivo) => pareceAntecedentes(archivo.name))) throw new Rechazo("antecedentes");
}

/** Los archivos que de verdad vienen en un campo: un campo vacío llega como un archivo sin nombre. */
export function archivosDe(datos: FormData, campo: string): File[] {
  return datos.getAll(campo).filter((valor): valor is File => valor instanceof File && valor.size > 0);
}

type Destino = { tipo: TipoDocumento; nombre: string; papel?: string | null };

/** Valida un archivo y lo guarda en el almacén. Devuelve lo que falta para crear su Documento. */
export async function recibir(archivo: File, destino: Destino) {
  if (archivo.size > MAXIMO_POR_ARCHIVO) throw new Rechazo("archivo_grande");
  const subido = Buffer.from(await archivo.arrayBuffer());
  // Una planilla Excel se guarda ya pasada a texto, que es lo que el lector del agente sabe leer.
  const planilla = pareceExcel(subido, archivo.name) ? textoDeExcel(subido) : null;
  const contenido = planilla ? Buffer.from(planilla, "utf8") : subido;
  const formato = planilla ? { mime: "text/plain", extension: "csv" } : reconocer(contenido, archivo.name);
  if (!formato) throw new Rechazo("formato");
  const id = randomUUID();
  return {
    id,
    tipo: destino.tipo,
    nombre: destino.nombre,
    papel: destino.papel ?? null,
    ruta: await guardar(id, contenido, formato),
    mime: formato.mime,
  };
}

/** Saca del almacén archivos que al final no quedaron como Documento. */
export const descartar = (subidos: { ruta: string }[]) =>
  Promise.all(subidos.map(({ ruta }) => borrar(ruta).catch(() => undefined)));

/** Recibe un lote: si un archivo no vale, no queda guardado ninguno. */
export async function recibirTodos(lote: { archivo: File; destino: Destino }[]) {
  const resultados = await Promise.allSettled(lote.map(({ archivo, destino }) => recibir(archivo, destino)));
  const subidos = resultados.flatMap((resultado) => (resultado.status === "fulfilled" ? [resultado.value] : []));
  const rechazo = resultados.find((resultado) => resultado.status === "rejected");
  if (rechazo) {
    await descartar(subidos);
    throw rechazo.reason;
  }
  return subidos;
}
