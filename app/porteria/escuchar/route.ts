import { puede } from "@/lib/permisos";
import { preguntarEnPorteria, registroDeHoy, terminosDeLaObra } from "@/lib/porteria";
import { transcribir } from "@/lib/porteria/voz";
import { sesionActual } from "@/lib/sesion";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * La pregunta dicha: llega el audio grabado en el teléfono, se transcribe con ElevenLabs y se
 * responde como una pregunta escrita. 503 si no se pudo transcribir: la pantalla pide escribirla.
 */
export async function POST(pedido: Request) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || !puede(sesion.quien, "consultar_porteria")) {
    return Response.json({ error: "Sin permiso." }, { status: 403 });
  }
  const quien = sesion.quien;
  const datos = await pedido.formData().catch(() => null);
  const audio = datos?.get("audio");
  const obraId = datos?.get("obra");
  if (!(audio instanceof Blob) || typeof obraId !== "string" || audio.size === 0 || audio.size > MAX_BYTES) {
    return Response.json({ error: "Falta el audio." }, { status: 400 });
  }
  const texto = await transcribir(audio, await terminosDeLaObra(quien, obraId));
  if (texto === null) return Response.json({ error: "No se pudo transcribir." }, { status: 503 });
  const respuesta = texto ? await preguntarEnPorteria(quien, obraId, texto, "voz") : null;
  if (texto && !respuesta) return Response.json({ error: "Sin permiso." }, { status: 403 });
  return Response.json({ texto, respuesta, registro: await registroDeHoy(quien, obraId) });
}
