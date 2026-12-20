import { chatDe, coloresDelChat, riesgosDelChat, vencerSolicitudes } from "@/lib/chat";
import { sesionActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Lo que el chat de la obra vuelve a pedir cada tanto para saber si llegó algo nuevo.
export async function GET(pedido: Request) {
  const sesion = await sesionActual();
  if (!sesion || sesion.quien.tipo !== "usuario") return Response.json({ conversaciones: [], mensajes: [], agenteEncendido: false }, { status: 401 });
  // El color de las pestañas se pide aparte y menos seguido: calcular el semáforo cuesta más.
  if (new URL(pedido.url).searchParams.has("semaforo")) {
    const [colores, riesgos] = await Promise.all([coloresDelChat(sesion.quien), riesgosDelChat(sesion.quien)]);
    return Response.json({ colores, riesgos }, { headers: { "cache-control": "no-store" } });
  }
  await vencerSolicitudes(sesion.quien);
  return Response.json(await chatDe(sesion.quien), { headers: { "cache-control": "no-store" } });
}
