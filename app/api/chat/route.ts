import { chatDe } from "@/lib/chat";
import { sesionActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Lo que el chat de la obra vuelve a pedir cada tanto para saber si llegó algo nuevo.
export async function GET() {
  const sesion = await sesionActual();
  if (!sesion || sesion.quien.tipo !== "usuario") return Response.json({ conversaciones: [], mensajes: [] }, { status: 401 });
  return Response.json(await chatDe(sesion.quien), { headers: { "cache-control": "no-store" } });
}
