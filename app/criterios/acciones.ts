"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * El administrador de obra retira un criterio: el agente deja de tomarlo en cuenta en esa obra.
 * No cambia ningún veredicto ya puesto ni borra la corrección, que sigue en la historia.
 */
export async function retirarCriterio(correccionId: string, datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra");
  if (!puede(quien, "retirar_criterio")) return;
  const correccion = await db.correccion.findFirst({
    where: { AND: [{ id: correccionId, retiradaEn: null }, alcance(quien).correcciones] },
    include: { asignacion: true },
  });
  if (!correccion) return;
  const escrito = datos.get("motivo");
  const motivo = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
  await db.$transaction(async (tx) => {
    const { count } = await tx.correccion.updateMany({
      where: { id: correccion.id, retiradaEn: null },
      data: { retiradaEn: new Date() },
    });
    if (count === 0) return;
    await tx.bitacora.create({
      data: {
        obraId: correccion.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "retirar_criterio",
        contratoMarcoId: correccion.asignacion?.contratoMarcoId,
        asignacionId: correccion.asignacionId,
        entrada: { correccionId: correccion.id, ...(motivo ? { motivo } : {}) },
      },
    });
  });
  revalidatePath("/criterios");
}
