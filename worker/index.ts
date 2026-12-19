import "dotenv/config";
import { setTimeout as esperar } from "node:timers/promises";
import { procesarEvento } from "@/agente/procesar";
import { avisarSiSeRegularizo } from "@/lib/mes/regularizar";
import { plazosVencidos } from "@/agente/reloj";
import { metasPorRevisar } from "@/agente/reloj-metas";
import { db } from "@/lib/db";
import { encolar, PROCESO_DE_FONDO } from "@/lib/eventos";
import { atender, recuperarAbandonados, tomar } from "./cola";

// El proceso de fondo: toma los eventos de la cola, corre el agente y lleva el reloj. Del
// agente conoce dos funciones: procesarEvento y plazosVencidos, que dice qué plazos vencieron.

const A_LA_VEZ = 3;
const PAUSA_SIN_EVENTOS = 2_000;
const PAUSA_TRAS_UNA_FALLA = 10_000;
const CADA_MINUTO = 60_000;

let detener = false;
const hora = () => new Date().toLocaleTimeString("es-CL", { timeZone: "America/Santiago" });
const decir = (texto: string) => console.log(`${hora()}  ${texto}`);

async function trabajar() {
  while (!detener) {
    // Si la base no responde un momento, este trabajador espera y sigue: sin esto se detenía
    // para siempre mientras la señal de vida seguía diciendo que todo andaba bien.
    try {
      const fila = await tomar();
      if (!fila) {
        await esperar(PAUSA_SIN_EVENTOS);
        continue;
      }
      decir(`toma    ${fila.tipo} ${fila.id} (intento ${fila.intentos})`);
      const estado = await atender(fila, procesarEvento);
      if (estado === "terminado" && (await avisarSiSeRegularizo(fila)) > 0) decir(`regularizado  ${fila.id}: queda pedida la liberación de la retención`);
      decir(`${estado === "pendiente" ? "reintenta" : estado}  ${fila.tipo} ${fila.id}`);
    } catch (error) {
      console.error("No se pudo tomar o anotar un evento:", error);
      await esperar(PAUSA_TRAS_UNA_FALLA);
    }
  }
}

// Cada plazo vencido entra a la cola una sola vez: la clave es única, así que si otro proceso
// ya lo dejó, este lo salta.
async function dejarPlazosVencidos() {
  let dejados = 0;
  for (const { evento, clave } of [...(await plazosVencidos()), ...(await metasPorRevisar())]) {
    const entro = await encolar(db, evento, clave).then(
      () => true,
      () => false,
    );
    if (entro) dejados += 1;
  }
  return dejados;
}

async function vigilar() {
  while (!detener) {
    // Una vuelta del reloj que falla no detiene el proceso: se intenta de nuevo al minuto.
    try {
      const ahora = new Date();
      await db.latido.upsert({ where: { id: PROCESO_DE_FONDO }, update: { vistoEn: ahora }, create: { id: PROCESO_DE_FONDO, vistoEn: ahora } });
      const recuperados = await recuperarAbandonados();
      if (recuperados > 0) decir(`vuelven a la cola ${recuperados} eventos que quedaron a medias`);
      const vencidos = await dejarPlazosVencidos();
      if (vencidos > 0) decir(`el reloj deja en la cola ${vencidos} plazos vencidos`);
    } catch (error) {
      console.error("El reloj no pudo revisar los plazos:", error);
    }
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
