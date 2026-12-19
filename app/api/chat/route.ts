import { mensajesDelChat } from "@/lib/avisos/chat";
import { sesionActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Lo que el chat de la obra vuelve a pedir cada tanto para saber si llegó algo nuevo.
export async function GET() {
  const sesion = await sesionActual();
  if (!sesion || sesion.quien.tipo !== "usuario") return Response.json({ mensajes: [] }, { status: 401 });
  const mensajes = await mensajesDelChat(sesion.quien);
  return Response.json({ mensajes }, { headers: { "cache-control": "no-store" } });
}
