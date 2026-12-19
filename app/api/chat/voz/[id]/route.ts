import { textoParaDecir } from "@/app/_ui/formatoDelTexto";
import { chatDe } from "@/lib/chat";
import { hablarEnVivo } from "@/lib/porteria/voz";
import { sesionActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Lo ya generado se guarda en memoria: si alguien vuelve a apretar, no se paga dos veces.
const GUARDADOS = new Map<string, Uint8Array<ArrayBuffer>>();
const MAX_GUARDADOS = 60;
const ESPERA_MS = 30_000;

const responder = (audio: ReadableStream<Uint8Array> | Uint8Array<ArrayBuffer>) =>
  new Response(audio, {
    headers: { "content-type": "audio/mpeg", "cache-control": "private, max-age=86400", "x-content-type-options": "nosniff" },
  });

/**
 * Una respuesta del agente en el chat, en voz alta. Solo lee un mensaje que quien pide ya ve en
 * su chat, y solo si lo escribió el agente: nunca un texto que mande el navegador.
 */
export async function GET(_pedido: Request, { params }: RouteContext<"/api/chat/voz/[id]">) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario") return new Response(null, { status: 403 });
  const { id } = await params;
  const { mensajes } = await chatDe(sesion.quien);
  const mensaje = mensajes.find((m) => m.id === id && !m.autor);
  if (!mensaje) return new Response(null, { status: 404 });
  const texto = textoParaDecir(mensaje.asunto ? `${mensaje.asunto}.\n\n${mensaje.texto}` : mensaje.texto);
  if (!texto) return new Response(null, { status: 404 });

  const clave = `${id}:${texto}`;
  const guardado = GUARDADOS.get(clave);
  if (guardado) return responder(guardado);

  const audio = await hablarEnVivo(texto, "mp3_44100_64", ESPERA_MS);
  if (!audio) return new Response(null, { status: 503 });
  // Una copia va a quien escucha mientras llega; la otra se junta para guardarla entera.
  const [paraOir, paraGuardar] = audio.tee();
  void (async () => {
    const trozos: Uint8Array[] = [];
    const lector = paraGuardar.getReader();
    try {
      for (let r = await lector.read(); !r.done; r = await lector.read()) trozos.push(r.value);
    } catch {
      return;
    }
    const entero = new Uint8Array(new ArrayBuffer(trozos.reduce((n, t) => n + t.length, 0)));
    let i = 0;
    for (const t of trozos) {
      entero.set(t, i);
      i += t.length;
    }
    if (GUARDADOS.size >= MAX_GUARDADOS) GUARDADOS.delete(GUARDADOS.keys().next().value!);
    GUARDADOS.set(clave, entero);
  })();
  return responder(paraOir);
}
