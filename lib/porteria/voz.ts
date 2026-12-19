// La voz de la portería con ElevenLabs. Las llamadas salen siempre desde el servidor: la clave
// no llega al navegador. Sin clave, o si ElevenLabs no responde, se devuelve null y la pantalla
// usa la voz y el reconocimiento del navegador.

const API = "https://api.elevenlabs.io/v1";
// Transcripción rápida; los nombres de la obra van como términos clave para que los escriba bien.
const MODELO_TRANSCRIPCION = "scribe_v2";
// Texto a voz rápido y más natural que flash; se cambia con ELEVENLABS_MODEL_ID.
const MODELO_VOZ = "eleven_v4_turbo";
// «Cristian Cornejo», voz chilena de la biblioteca compartida. Se cambia con ELEVENLABS_VOICE_ID.
const VOZ_POR_DEFECTO = "ClNifCEVq1smkl4M3aTk";
// Menos estabilidad para que no suene leído; sin estilo ni refuerzo, que suman latencia.
const AJUSTES = { stability: 0.4, similarity_boost: 0.75, style: 0, use_speaker_boost: false, speed: 1.05 };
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

function pedirVoz(texto: string, formato: string, enVivo: boolean, esperaMs = ESPERA_MS) {
  const llave = clave();
  if (!llave) return null;
  const voz = process.env.ELEVENLABS_VOICE_ID?.trim() || VOZ_POR_DEFECTO;
  const modelo = process.env.ELEVENLABS_MODEL_ID?.trim() || MODELO_VOZ;
  const ruta = `${API}/text-to-speech/${encodeURIComponent(voz)}${enVivo ? "/stream" : ""}?output_format=${formato}`;
  return fetch(ruta, {
    method: "POST",
    headers: { "xi-api-key": llave, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({
      text: texto,
      model_id: modelo,
      language_code: "es",
      // Para que diga bien las horas y los números.
      apply_text_normalization: "on",
      voice_settings: AJUSTES,
    }),
    signal: AbortSignal.timeout(esperaMs),
  });
}

/** El audio MP3 completo de un texto, o null si no se pudo generar. Lo usa la grabación del guion. */
export async function hablar(texto: string, formato = "mp3_44100_64"): Promise<ArrayBuffer | null> {
  try {
    const respuesta = await pedirVoz(texto, formato, false);
    if (!respuesta) return null;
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

/** El audio MP3 a medida que se genera, para empezar a sonar con el primer trozo. */
// `esperaMs` cubre también la lectura del audio: un texto largo necesita más que una frase de radio.
export async function hablarEnVivo(
  texto: string,
  formato = "mp3_44100_64",
  esperaMs = ESPERA_MS,
): Promise<ReadableStream<Uint8Array> | null> {
  try {
    const respuesta = await pedirVoz(texto, formato, true, esperaMs);
    if (!respuesta) return null;
    if (!respuesta.ok || !respuesta.body) {
      console.error(`El texto a voz respondió ${respuesta.status}.`);
      return null;
    }
    return respuesta.body;
  } catch (error) {
    console.error("El texto a voz no respondió:", error instanceof Error ? error.message : error);
    return null;
  }
}
