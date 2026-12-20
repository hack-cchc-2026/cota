import { abrir } from "@/lib/almacen";
import { archivosDelPase, carpetaDelPase, fichaDe, nombreDeArchivo, paseActual, registrar } from "@/lib/fiscalizacion/acceso";
import { carpetaEnPdf } from "@/lib/fiscalizacion/pdf";
import { armarZip } from "@/lib/fiscalizacion/zip";

const sinBarras = (texto: string) => texto.replace(/[\\/:*?"<>|]/g, "-").trim();

// La carpeta completa del contratista en un solo archivo: una carpeta por trabajador y una con
// los documentos del contratista. Un archivo que falta en el almacén se salta y se nombra.
export async function GET(pedido: Request) {
  const pase = await paseActual();
  if (!pase) return new Response("Esta fiscalización ya no está abierta.", { status: 404 });
  const documentos = await archivosDelPase(pase);
  if (new URL(pedido.url).searchParams.has("pdf")) return enUnSoloPdf(pase, documentos);
  const archivos: { nombre: string; contenido: Buffer }[] = [];
  const faltan: string[] = [];
  for (const [i, documento] of documentos.entries()) {
    const carpeta = sinBarras(documento.asignacion?.trabajador.nombre ?? "Documentos del contratista");
    const nombre = `${carpeta}/${String(i + 1).padStart(3, "0")} ${sinBarras(nombreDeArchivo(documento))}`;
    try {
      if (documento.ruta) archivos.push({ nombre, contenido: await abrir(documento.ruta) });
      else if (documento.texto) archivos.push({ nombre, contenido: Buffer.from(documento.texto, "utf8") });
    } catch {
      faltan.push(nombre);
    }
  }
  if (faltan.length > 0) {
    archivos.push({ nombre: "No se pudieron incluir.txt", contenido: Buffer.from(faltan.join("\n"), "utf8") });
  }
  await registrar(pase, "descarga_de_fiscalizacion", { carpetaCompleta: true, documentos: archivos.length });
  return new Response(new Uint8Array(armarZip(archivos)), {
    headers: {
      "cache-control": "private, no-store",
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="carpeta-de-fiscalizacion.zip"',
    },
  });
}

// La misma carpeta en un solo PDF: la ficha, el índice y los documentos, agrupados por trabajador.
async function enUnSoloPdf(pase: NonNullable<Awaited<ReturnType<typeof paseActual>>>, documentos: Awaited<ReturnType<typeof archivosDelPase>>) {
  const carpeta = await carpetaDelPase(pase);
  const leer = async (documento: (typeof documentos)[number]) => ({
    nombre: documento.nombre,
    mime: documento.mime,
    texto: documento.texto,
    contenido: documento.ruta ? await abrir(documento.ruta).catch(() => null) : null,
  });
  const grupos = [
    { titulo: "Documentos del contratista", archivos: await Promise.all(documentos.filter((d) => !d.asignacionId).map(leer)) },
    ...(await Promise.all(
      carpeta.personas.map(async (persona) => ({
        titulo: persona.trabajador.nombre,
        archivos: await Promise.all(documentos.filter((d) => d.asignacionId === persona.asignacionId).map(leer)),
      })),
    )),
  ];
  const pdf = await carpetaEnPdf(fichaDe(carpeta), grupos);
  await registrar(pase, "descarga_de_fiscalizacion", { carpetaCompleta: true, enPdf: true, documentos: documentos.length });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "cache-control": "private, no-store",
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="carpeta-de-fiscalizacion.pdf"',
    },
  });
}
