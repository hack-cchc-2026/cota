import { conversacionesDe } from "@/lib/chat";
import { transcribir } from "@/lib/porteria/voz";
import { sesionActual } from "@/lib/sesion";

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * El dictado del chat: llega lo que la persona grabó y vuelve el texto, que ella revisa y envía.
 * No escribe nada en el chat. 503 si no se pudo transcribir: la pantalla pide escribirlo.
 */
export async function POST(pedido: Request) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario") return Response.json({ error: "Sin permiso." }, { status: 403 });
  const conversaciones = await conversacionesDe(sesion.quien);
  if (conversaciones.length === 0) return Response.json({ error: "Sin permiso." }, { status: 403 });
  const datos = await pedido.formData().catch(() => null);
  const audio = datos?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0 || audio.size > MAX_BYTES) {
    return Response.json({ error: "Falta el audio." }, { status: 400 });
  }
  // Los nombres de sus obras y contratistas ayudan a que se escriban bien.
  const terminos = [...new Set(conversaciones.flatMap((c) => [c.obra, c.contratista]))];
  const texto = await transcribir(audio, terminos);
  if (texto === null) return Response.json({ error: "No se pudo transcribir." }, { status: 503 });
  return Response.json({ texto }, { headers: { "cache-control": "no-store" } });
}
