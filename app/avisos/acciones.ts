"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Marca como leído un aviso del agente. Solo lo marca alguien de la empresa a la que va
 * dirigido: la constructora ve los avisos que recibió un contratista, pero no los lee por él.
 */
export async function marcarAvisoLeido(avisoId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  await db.aviso.updateMany({
    where: { AND: [{ id: avisoId, paraEmpresaId: quien.empresaId, leidoEn: null }, alcance(quien).avisos] },
    data: { leidoEn: new Date() },
  });
  revalidatePath("/", "layout");
}
