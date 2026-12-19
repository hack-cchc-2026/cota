import { eventoDesdeFila } from "@/agente/procesar";
import { db } from "@/lib/db";
import type { ProcesarEvento } from "@/lib/tipos";
import type { Evento, Prisma } from "@/prisma/generated/client";

const INTENTOS = 3;
const ESPERA_ENTRE_INTENTOS = 30_000;
// Pasado este tiempo, un evento «en proceso» es de un proceso de fondo que se cayó.
const ABANDONO = 30 * 60_000;

/**
 * Toma el evento pendiente más antiguo, o null si no hay. Lo marca «en proceso» con una
 * actualización condicionada: si dos procesos lo intentan a la vez, solo uno se lo lleva.
 */
export async function tomar(filtro: Prisma.EventoWhereInput = {}): Promise<Evento | null> {
  for (;;) {
    const ahora = new Date();
    const siguiente = await db.evento.findFirst({
      where: { AND: [filtro, { estado: "pendiente", disponibleEn: { lte: ahora } }] },
      orderBy: { creadoEn: "asc" },
      select: { id: true },
    });
    if (!siguiente) return null;
    const { count } = await db.evento.updateMany({
      where: { id: siguiente.id, estado: "pendiente" },
      data: { estado: "en_proceso", tomadoEn: ahora, intentos: { increment: 1 } },
    });
    if (count === 1) return db.evento.findUniqueOrThrow({ where: { id: siguiente.id } });
  }
}

/** Corre el agente sobre un evento ya tomado y deja anotado cómo terminó. */
export async function atender(fila: Evento, procesar: ProcesarEvento) {
  let estado: "terminado" | "tope_de_vueltas" | "fallido" = "fallido";
  let vueltas: number | null = null;
  let error: string | null = null;
  let reintentar = false;
  try {
    const resultado = await procesar(eventoDesdeFila(fila));
    ({ estado, vueltas, error } = resultado);
    reintentar = estado === "fallido" && fila.intentos < INTENTOS;
  } catch (falla) {
    // Un evento que no se puede ni armar no mejora con otro intento.
    error = falla instanceof Error ? falla.message : String(falla);
  }

  // Con updateMany, un evento que alguien borró mientras se atendía (el examen borra los suyos
  // al terminar) no bota el proceso de fondo: simplemente no hay nada que anotar. Y solo anota
  // quien todavía lo tiene tomado: si tardó tanto que volvió a la cola y otro lo tomó, el
  // final lo escribe ese otro.
  const tomado = { id: fila.id, estado: "en_proceso", tomadoEn: fila.tomadoEn } as const;
  if (reintentar) {
    await db.evento.updateMany({
      where: tomado,
      data: { estado: "pendiente", error, disponibleEn: new Date(Date.now() + fila.intentos * ESPERA_ENTRE_INTENTOS) },
    });
    return "pendiente" as const;
  }
  await db.evento.updateMany({ where: tomado, data: { estado, vueltas, error, terminadoEn: new Date() } });
  return estado;
}

/**
 * Devuelve a la cola los eventos que un proceso caído dejó a medias. El que ya gastó sus
 * intentos queda fallido: un evento que bota el proceso cada vez no vuelve para siempre.
 */
export async function recuperarAbandonados(): Promise<number> {
  const abandonado = { estado: "en_proceso", tomadoEn: { lt: new Date(Date.now() - ABANDONO) } } as const;
  await db.evento.updateMany({
    where: { ...abandonado, intentos: { gte: INTENTOS } },
    data: { estado: "fallido", error: "El proceso de fondo se detuvo cada vez que tomó este evento.", terminadoEn: new Date() },
  });
  const { count } = await db.evento.updateMany({ where: abandonado, data: { estado: "pendiente" } });
  return count;
}

/**
 * Al arrancar el servicio desplegado, donde corre un solo proceso de fondo: todo lo que figura
 * «en proceso» es de la corrida anterior, que ya no existe. Vuelve a la cola de inmediato, sin
 * esperar el plazo de abandono. En local no se usa: puede haber otro proceso atendiendo.
 */
export async function recuperarTrasReinicio(): Promise<number> {
  await db.evento.updateMany({
    where: { estado: "en_proceso", intentos: { gte: INTENTOS } },
    data: { estado: "fallido", error: "El proceso de fondo se detuvo cada vez que tomó este evento.", terminadoEn: new Date() },
  });
  const { count } = await db.evento.updateMany({ where: { estado: "en_proceso" }, data: { estado: "pendiente" } });
  return count;
}
