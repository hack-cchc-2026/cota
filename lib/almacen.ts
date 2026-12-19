import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Carpeta privada del servidor. Nada de aquí se sirve con una dirección pública: los archivos
// salen solo por app/documentos/[id], que comprueba el permiso.
const carpeta = () => path.resolve(process.env["ALMACEN_DIR"] || "./uploads");

export type Formato = { mime: string; extension: string };

const empiezaCon = (contenido: Buffer, bytes: number[], desde = 0) =>
  bytes.every((byte, indice) => contenido[desde + indice] === byte);

function esTexto(contenido: Buffer): boolean {
  if (contenido.includes(0)) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(contenido);
    return true;
  } catch {
    return false;
  }
}

/**
 * Reconoce el formato por el contenido y no por lo que diga quien lo sube.
 * Son los formatos que el lector del agente sabe leer.
 */
export function reconocer(contenido: Buffer, nombre: string): Formato | null {
  if (empiezaCon(contenido, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: "application/pdf", extension: "pdf" };
  if (empiezaCon(contenido, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", extension: "jpg" };
  if (empiezaCon(contenido, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", extension: "png" };
  if (empiezaCon(contenido, [0x52, 0x49, 0x46, 0x46]) && empiezaCon(contenido, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { mime: "image/webp", extension: "webp" };
  }
  if (/\.txt$/i.test(nombre) && esTexto(contenido)) return { mime: "text/plain", extension: "txt" };
  // Lo que exporta un reloj o un torniquete: el lector lo lee como texto.
  if (/\.csv$/i.test(nombre) && esTexto(contenido)) return { mime: "text/plain", extension: "csv" };
  return null;
}

/** Guarda el archivo de un documento y devuelve su ruta dentro del almacén. */
export async function guardar(documentoId: string, contenido: Buffer, formato: Formato): Promise<string> {
  const ruta = `${documentoId}.${formato.extension}`;
  await mkdir(carpeta(), { recursive: true });
  await writeFile(path.join(carpeta(), ruta), contenido, { flag: "wx" });
  return ruta;
}

export function abrir(ruta: string): Promise<Buffer> {
  return readFile(path.join(carpeta(), path.basename(ruta)));
}

/** Borra el archivo de un documento que se quitó. Si ya no está, no pasa nada. */
export async function borrar(ruta: string | null): Promise<void> {
  if (ruta) await rm(path.join(carpeta(), path.basename(ruta)), { force: true });
}
