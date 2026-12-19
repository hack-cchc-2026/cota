import { inflateRawSync } from "node:zlib";
import { MAXIMO_POR_ARCHIVO, MAXIMO_POR_CARPETA, Rechazo } from "@/lib/documentos";

// Un .zip con la carpeta de la cuadrilla: se abre aquí y cada archivo sigue el mismo camino que
// si lo hubieran soltado suelto. Con topes, porque un zip chico puede traer mucho adentro.

const MAXIMO_EN_TOTAL = 60 * 1024 * 1024;

export const esZip = (archivo: File) => archivo.name.toLowerCase().endsWith(".zip");

/** Los archivos de un .zip. El nombre guarda la subcarpeta, que suele ser el nombre del trabajador. */
export function archivosDelZip(zip: Buffer): File[] {
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0) throw new Rechazo("formato");
  const cuantos = zip.readUInt16LE(fin + 10);
  const archivos: File[] = [];
  let total = 0;
  let puntero = zip.readUInt32LE(fin + 16);
  try {
    for (let i = 0; i < cuantos; i++) {
      if (zip.readUInt32LE(puntero) !== 0x02014b50) throw new Rechazo("formato");
      const metodo = zip.readUInt16LE(puntero + 10);
      const comprimido = zip.readUInt32LE(puntero + 20);
      const largoNombre = zip.readUInt16LE(puntero + 28);
      const local = zip.readUInt32LE(puntero + 42);
      const ruta = zip.toString("utf8", puntero + 46, puntero + 46 + largoNombre);
      puntero += 46 + largoNombre + zip.readUInt16LE(puntero + 30) + zip.readUInt16LE(puntero + 32);

      const partes = ruta.split("/").filter(Boolean);
      const nombre = partes.at(-1) ?? "";
      // Las carpetas, los archivos ocultos y lo que agrega el computador al comprimir no son papeles.
      if (ruta.endsWith("/") || nombre.startsWith(".") || partes.includes("__MACOSX")) continue;
      if (metodo !== 0 && metodo !== 8) throw new Rechazo("formato");
      if (archivos.length >= MAXIMO_POR_CARPETA) throw new Rechazo("muchos_archivos");
      const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const datos = zip.subarray(inicio, inicio + comprimido);
      const contenido = metodo === 0 ? datos : inflateRawSync(datos, { maxOutputLength: MAXIMO_POR_ARCHIVO + 1 });
      total += contenido.length;
      if (contenido.length > MAXIMO_POR_ARCHIVO || total > MAXIMO_EN_TOTAL) throw new Rechazo("archivo_grande");
      archivos.push(new File([new Uint8Array(contenido)], partes.slice(-2).join(" · ")));
    }
  } catch (error) {
    // Un zip dañado o que al abrirse pasa el tope se rechaza entero, con un motivo que se entiende.
    if (error instanceof Rechazo) throw error;
    throw new Rechazo(error instanceof RangeError ? "archivo_grande" : "formato");
  }
  return archivos;
}
