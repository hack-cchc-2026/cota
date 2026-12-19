import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { claveDeAudio, frasesDelGuion } from "@/lib/porteria/guion";
import { hablar } from "@/lib/porteria/voz";

// Graba con ElevenLabs las respuestas del guion de la portería, para que la demo suene sin
// internet. Necesita ELEVENLABS_API_KEY. Escribe en public/porteria/guion/. Solo graba las frases
// que no estén ya grabadas; las que salieron del guion quedan fuera del índice.

async function grabar() {
  const carpeta = path.join(process.cwd(), "public", "porteria", "guion");
  mkdirSync(carpeta, { recursive: true });
  const rutaDelIndice = path.join(carpeta, "indice.json");
  const antes: Record<string, string> = existsSync(rutaDelIndice) ? JSON.parse(readFileSync(rutaDelIndice, "utf8")) : {};
  const usados = new Set(Object.values(antes));
  let siguiente = 1;
  const libre = () => {
    while (usados.has(`${String(siguiente).padStart(2, "0")}.mp3`)) siguiente++;
    const archivo = `${String(siguiente).padStart(2, "0")}.mp3`;
    usados.add(archivo);
    return archivo;
  };
  const indice: Record<string, string> = {};
  for (const frase of frasesDelGuion()) {
    const clave = claveDeAudio(frase);
    const grabado = antes[clave];
    if (grabado && existsSync(path.join(carpeta, grabado))) {
      indice[clave] = grabado;
      continue;
    }
    const audio = await hablar(frase, "mp3_22050_32");
    if (!audio) throw new Error(`No se pudo grabar: ${frase}`);
    const archivo = libre();
    writeFileSync(path.join(carpeta, archivo), Buffer.from(audio));
    indice[clave] = archivo;
    console.log(archivo, frase);
  }
  writeFileSync(rutaDelIndice, `${JSON.stringify(indice, null, 2)}\n`);
}

void grabar();
