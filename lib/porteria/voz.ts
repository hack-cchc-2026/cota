// La voz de la portería con ElevenLabs. Las llamadas salen siempre desde el servidor: la clave
// no llega al navegador. Sin clave, o si ElevenLabs no responde, se devuelve null y la pantalla
// usa la voz y el reconocimiento del navegador.

const API = "https://api.elevenlabs.io/v1";
// Transcripción rápida; los nombres de la obra van como términos clave para que los escriba bien.
const MODELO_TRANSCRIPCION = "scribe_v2";
// Texto a voz de baja latencia que habla español.
const MODELO_VOZ = "eleven_flash_v2_5";
// «Daniel», voz de locutor. Se puede cambiar con ELEVENLABS_VOICE_ID.
const VOZ_POR_DEFECTO = "onwK4e9ZLuTAKqWW03F9";
const ESPERA_MS = 8000;
const MAX_TERMINOS = 100;

const clave = () => process.env.ELEVENLABS_API_KEY?.trim() || null;

export const hayVozDelServidor = () => clave() !== null;

/** El texto de lo que se dijo, o null si no se pudo transcribir. */
export async function transcribir(audio: Blob, terminos: string[]): Promise<string | null> {
  const llave = clave();
  if (!llave) return null;
  const pedir = async (conTerminos: boolean) => {
    const datos = new FormData();
    datos.append("file", audio, "pregunta");
    datos.append("model_id", MODELO_TRANSCRIPCION);
    datos.append("language_code", "es");
    datos.append("tag_audio_events", "false");
    if (conTerminos) for (const termino of terminos.slice(0, MAX_TERMINOS)) datos.append("keyterms", termino);
    return fetch(`${API}/speech-to-text`, {
      method: "POST",
      headers: { "xi-api-key": llave },
      body: datos,
      signal: AbortSignal.timeout(ESPERA_MS),
    });
  };
  try {
    let respuesta = await pedir(terminos.length > 0);
    // Si los términos no le gustan, se intenta una vez sin ellos.
    if (respuesta.status === 400 || respuesta.status === 422) respuesta = await pedir(false);
    if (!respuesta.ok) {
      console.error(`La transcripción respondió ${respuesta.status}.`);
      return null;
    }
    const { text } = (await respuesta.json()) as { text?: unknown };
    return typeof text === "string" ? text.trim() : null;
  } catch (error) {
    console.error("La transcripción no respondió:", error instanceof Error ? error.message : error);
    return null;
  }
}

/** El audio MP3 de un texto, o null si no se pudo generar. */
export async function hablar(texto: string, formato = "mp3_44100_64"): Promise<ArrayBuffer | null> {
  const llave = clave();
  if (!llave) return null;
  const voz = process.env.ELEVENLABS_VOICE_ID?.trim() || VOZ_POR_DEFECTO;
  try {
    const respuesta = await fetch(`${API}/text-to-speech/${encodeURIComponent(voz)}?output_format=${formato}`, {
      method: "POST",
      headers: { "xi-api-key": llave, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({
        text: texto,
        model_id: MODELO_VOZ,
        language_code: "es",
        // Flash no dice bien las horas si no se le pide normalizar el texto.
        apply_text_normalization: "on",
        voice_settings: { stability: 0.6, similarity_boost: 0.75, speed: 1.05 },
      }),
      signal: AbortSignal.timeout(ESPERA_MS),
    });
    if (!respuesta.ok) {
      console.error(`El texto a voz respondió ${respuesta.status}.`);
      return null;
    }
    return await respuesta.arrayBuffer();
  } catch (error) {
    console.error("El texto a voz no respondió:", error instanceof Error ? error.message : error);
    return null;
  }
}
