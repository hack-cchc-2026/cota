import { abrir } from "@/lib/almacen";
import { documentoDelPase, nombreDeArchivo, paseActual, registrar } from "@/lib/fiscalizacion/acceso";
import { enPdf } from "@/lib/fiscalizacion/pdf";

const noExiste = () => new Response("Este documento no existe o no entra en esta fiscalización.", { status: 404 });

// Un documento para el fiscalizador: solo si entra en su pase, y cada entrega queda registrada.
export async function GET(pedido: Request, { params }: RouteContext<"/fiscalizacion/dt/documento/[id]">) {
  const pase = await paseActual();
  if (!pase) return noExiste();
  const { id } = await params;
  const documento = await documentoDelPase(pase, id);
  if (!documento) return noExiste();

  const consulta = new URL(pedido.url).searchParams;
  // La copia en PDF: un PDF sale tal cual, una foto o un texto se convierten. Si no se puede
  // convertir, más abajo se entrega el original.
  if (consulta.has("pdf")) {
    const contenido = documento.ruta ? await abrir(documento.ruta) : null;
    const pdf = await enPdf({ nombre: documento.nombre, mime: documento.mime, contenido, texto: documento.texto });
    if (pdf) {
      await registrar(pase, "descarga_de_fiscalizacion", { documentoId: documento.id, nombre: documento.nombre, enPdf: true });
      return new Response(new Uint8Array(pdf), {
        headers: {
          "cache-control": "private, no-store",
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(documento.nombre.replace(/\.[a-z0-9]{2,4}$/i, ""))}.pdf`,
        },
      });
    }
  }
  const descarga = consulta.has("descargar") || consulta.has("pdf");
  const nombre = encodeURIComponent(nombreDeArchivo(documento));
  const cabeceras = {
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "content-disposition": `${descarga ? "attachment" : "inline"}; filename*=UTF-8''${nombre}`,
  };
  let respuesta: Response | null = null;
  if (documento.ruta && documento.mime) {
    const contenido = await abrir(documento.ruta);
    const tipo = documento.mime === "text/plain" ? "text/plain; charset=utf-8" : documento.mime;
    respuesta = new Response(new Uint8Array(contenido), { headers: { ...cabeceras, "content-type": tipo } });
  } else if (documento.texto) {
    respuesta = new Response(documento.texto, { headers: { ...cabeceras, "content-type": "text/plain; charset=utf-8" } });
  }
  if (!respuesta) return noExiste();
  await registrar(pase, "descarga_de_fiscalizacion", { documentoId: documento.id, nombre: documento.nombre });
  return respuesta;
}
