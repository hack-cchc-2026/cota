import { db } from "@/lib/db";
import type { Evento } from "@/lib/tipos";
import type { Prisma } from "@/prisma/generated/client";

type SinLoQuePoneLaCola<T> = T extends unknown ? Omit<T, "id" | "creadoEn"> : never;
export type EventoNuevo = SinLoQuePoneLaCola<Evento>;

/**
 * Deja un evento en la cola. Es lo único que hacen la web y el reloj para despertar al
 * agente: el proceso de fondo lo toma después. Con `clave`, el mismo evento no entra dos veces.
 */
export function encolar(
  base: Prisma.TransactionClient | typeof db,
  { tipo, obraId, porCuentaDe, ...datos }: EventoNuevo,
  clave?: string,
) {
  return base.evento.create({
    data: {
      tipo,
      obraId,
      porCuentaDeRol: porCuentaDe.rol,
      porCuentaDeEmpresaId: porCuentaDe.empresaId,
      datos,
      clave,
    },
  });
}

const SIN_TERMINAR = ["fallido", "tope_de_vueltas"] as const;

/** La última vez que se le pidió al agente revisar documentos de esta asignación, y cómo terminó. */
export async function ultimaRevision(obraId: string, asignacionId: string) {
  const evento = await db.evento.findFirst({
    where: {
      obraId,
      tipo: "documentos_recibidos",
      datos: { path: ["documentos"], array_contains: [{ asignacionId }] },
    },
    orderBy: { creadoEn: "desc" },
    select: { id: true, estado: true },
  });
  return evento && { id: evento.id, noTermino: (SIN_TERMINAR as readonly string[]).includes(evento.estado) };
}

/**
 * Devuelve a la cola un evento que el agente no pudo terminar. Es el mismo evento, no uno
 * nuevo: lo que ya se avisó con él no se avisa otra vez.
 */
export async function reintentar(eventoId: string): Promise<boolean> {
  const { count } = await db.evento.updateMany({
    where: { id: eventoId, estado: { in: [...SIN_TERMINAR] } },
    data: { estado: "pendiente", intentos: 0, error: null, disponibleEn: new Date(), terminadoEn: null },
  });
  return count > 0;
}
