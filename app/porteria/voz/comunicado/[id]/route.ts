import { textoDeComunicado } from "@/lib/porteria/comunicados";
import { hablarEnVivo } from "@/lib/porteria/voz";
import { sesionActual } from "@/lib/sesion";

/** El audio de un comunicado al portero. Arma el texto en el servidor: no lee uno del navegador. */
export async function GET(_pedido: Request, { params }: RouteContext<"/porteria/voz/comunicado/[id]">) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario") return new Response(null, { status: 403 });
  const { id } = await params;
  const texto = await textoDeComunicado(sesion.quien, id);
  if (!texto) return new Response(null, { status: 404 });
  const audio = await hablarEnVivo(texto);
  if (!audio) return new Response(null, { status: 503 });
  return new Response(audio, {
    headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=600", "x-content-type-options": "nosniff" },
  });
}
