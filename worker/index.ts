import "dotenv/config";
import { setTimeout as esperar } from "node:timers/promises";
import { procesarEvento } from "@/agente/procesar";
import { db } from "@/lib/db";
import { atender, recuperarAbandonados, tomar } from "./cola";

// El proceso de fondo: toma los eventos de la cola y corre el agente. Del agente solo
// conoce una función, procesarEvento.

const A_LA_VEZ = 3;
const PAUSA_SIN_EVENTOS = 2_000;
const CADA_MINUTO = 60_000;

let detener = false;
const hora = () => new Date().toLocaleTimeString("es-CL", { timeZone: "America/Santiago" });
const decir = (texto: string) => console.log(`${hora()}  ${texto}`);

async function trabajar() {
  while (!detener) {
    const fila = await tomar();
    if (!fila) {
      await esperar(PAUSA_SIN_EVENTOS);
      continue;
    }
    decir(`toma    ${fila.tipo} ${fila.id} (intento ${fila.intentos})`);
    const estado = await atender(fila, procesarEvento);
    decir(`${estado === "pendiente" ? "reintenta" : estado}  ${fila.tipo} ${fila.id}`);
  }
}

async function vigilar() {
  while (!detener) {
    const recuperados = await recuperarAbandonados();
    if (recuperados > 0) decir(`vuelven a la cola ${recuperados} eventos que quedaron a medias`);
    await esperar(CADA_MINUTO, undefined, { ref: false });
  }
}

async function main() {
  if (!process.env["ANTHROPIC_API_KEY"]) {
    console.warn("Falta ANTHROPIC_API_KEY: los eventos van a fallar hasta que esté en .env.");
  }
  for (const senal of ["SIGINT", "SIGTERM"] as const) {
    process.once(senal, () => {
      decir("termina lo que tiene tomado y se detiene");
      detener = true;
    });
  }
  decir(`proceso de fondo en marcha, hasta ${A_LA_VEZ} eventos a la vez`);
  void vigilar();
  await Promise.all(Array.from({ length: A_LA_VEZ }, trabajar));
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
