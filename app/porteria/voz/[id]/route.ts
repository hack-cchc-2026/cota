import { puede } from "@/lib/permisos";
import { respuestaDeConsulta } from "@/lib/porteria";
import { hablarEnVivo } from "@/lib/porteria/voz";
import { sesionActual } from "@/lib/sesion";

/**
 * El audio de la respuesta de una consulta. Solo dice lo que la portería ya respondió: no lee
 * un texto que mande el navegador.
 */
export async function GET(_pedido: Request, { params }: RouteContext<"/porteria/voz/[id]">) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || !puede(sesion.quien, "consultar_porteria")) {
    return new Response(null, { status: 403 });
  }
  const { id } = await params;
  const texto = await respuestaDeConsulta(sesion.quien, id);
  if (!texto) return new Response(null, { status: 404 });
  const audio = await hablarEnVivo(texto);
  if (!audio) return new Response(null, { status: 503 });
  return new Response(audio, {
    headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=600", "x-content-type-options": "nosniff" },
  });
}
