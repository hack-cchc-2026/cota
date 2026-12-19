"use server";

import { redirect } from "next/navigation";
import { aprobarPropuesta, rechazarPropuesta, RechazoDeCaso } from "@/lib/casos/decidir";
import { exigirUsuario } from "@/lib/sesion";

type Sesion = Awaited<ReturnType<typeof exigirUsuario>>;

async function decidir(casoId: string, cambio: (sesion: Sesion) => Promise<void>): Promise<never> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const destino = new URLSearchParams({ caso: casoId });
  try {
    await cambio(sesion);
  } catch (error) {
    if (!(error instanceof RechazoDeCaso)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/casos?${destino}`);
}

export async function aprobarCaso(casoId: string) {
  return decidir(casoId, ({ quien, nombre }) => aprobarPropuesta(quien, nombre, casoId));
}

/** El formulario trae el campo `motivo`. */
export async function rechazarCaso(casoId: string, datos: FormData) {
  return decidir(casoId, ({ quien, nombre }) => rechazarPropuesta(quien, nombre, casoId, datos.get("motivo")));
}
