"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { reintentar } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Alguien de la constructora le pide al agente intentar de nuevo un trabajo que no pudo
 * terminar. Vuelve a la cola el mismo evento: lo que ya avisó con él no se avisa otra vez.
 */
export async function reintentarEvento(eventoId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  if (!puede(quien, "reintentar_evento")) return;
  const evento = await db.evento.findFirst({
    where: { id: eventoId, obra: alcance(quien).obras },
    select: { id: true, obraId: true, tipo: true },
  });
  if (!evento || !(await reintentar(evento.id))) return;
  await db.bitacora.create({
    data: {
      obraId: evento.obraId,
      actor: "persona",
      usuarioId: quien.usuarioId,
      accion: "reintentar_evento",
      entrada: { eventoId: evento.id, tipo: evento.tipo },
    },
  });
  revalidatePath("/agente");
}
