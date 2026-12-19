import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { claveDeAudio, frasesDelGuion } from "@/lib/porteria/guion";
import { hablar } from "@/lib/porteria/voz";

// Graba con ElevenLabs las respuestas del guion de la portería, para que la demo suene sin
// internet. Necesita ELEVENLABS_API_KEY. Escribe en public/porteria/guion/.

async function grabar() {
  const carpeta = path.join(process.cwd(), "public", "porteria", "guion");
  mkdirSync(carpeta, { recursive: true });
  const indice: Record<string, string> = {};
  for (const [i, frase] of frasesDelGuion().entries()) {
    const audio = await hablar(frase, "mp3_22050_32");
    if (!audio) throw new Error(`No se pudo grabar: ${frase}`);
    const archivo = `${String(i + 1).padStart(2, "0")}.mp3`;
    writeFileSync(path.join(carpeta, archivo), Buffer.from(audio));
    indice[claveDeAudio(frase)] = archivo;
    console.log(archivo, frase);
  }
  writeFileSync(path.join(carpeta, "indice.json"), `${JSON.stringify(indice, null, 2)}\n`);
}

void grabar();
