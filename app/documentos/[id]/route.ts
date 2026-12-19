import { abrir } from "@/lib/almacen";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { sesionActual } from "@/lib/sesion";

const noExiste = () => new Response("Este documento no existe o no lo puedes ver.", { status: 404 });

// La única salida de los archivos subidos: solo para quien tiene el documento en su alcance.
export async function GET(_pedido: Request, { params }: RouteContext<"/documentos/[id]">) {
  const sesion = await sesionActual();
  if (!sesion) return noExiste();
  const { id } = await params;
  const documento = await db.documento.findFirst({ where: { AND: [{ id }, alcance(sesion.quien).documentos] } });
  if (!documento) return noExiste();

  const cabeceras = {
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
    "content-security-policy": "sandbox",
  };
  if (documento.ruta && documento.mime) {
    const contenido = await abrir(documento.ruta);
    const tipo = documento.mime === "text/plain" ? "text/plain; charset=utf-8" : documento.mime;
    return new Response(new Uint8Array(contenido), { headers: { ...cabeceras, "content-type": tipo } });
  }
  if (documento.texto) {
    return new Response(documento.texto, { headers: { ...cabeceras, "content-type": "text/plain; charset=utf-8" } });
  }
  return noExiste();
}
