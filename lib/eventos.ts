import type { db } from "@/lib/db";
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
