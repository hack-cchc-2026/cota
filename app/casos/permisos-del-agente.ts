"use server";

import { redirect } from "next/navigation";
import { darPermiso, declinarPermiso, quitarPermiso, RechazoDePermiso } from "@/lib/autonomia";
import { exigirUsuario } from "@/lib/sesion";

type Sesion = Awaited<ReturnType<typeof exigirUsuario>>;

async function cambiar(listo: string, cambio: (sesion: Sesion) => Promise<void>): Promise<never> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const destino = new URLSearchParams();
  try {
    await cambio(sesion);
    destino.set("permiso", listo);
  } catch (error) {
    if (!(error instanceof RechazoDePermiso)) throw error;
    destino.set("permiso_falla", error.falla);
  }
  redirect(`/casos?${destino}#solo`);
}

export async function aceptarPermiso(contratoMarcoId: string, clase: string) {
  return cambiar("dado", ({ quien, nombre }) => darPermiso(quien, nombre, contratoMarcoId, clase));
}

export async function noDarPermiso(contratoMarcoId: string, clase: string) {
  return cambiar("declinado", ({ quien }) => declinarPermiso(quien, contratoMarcoId, clase));
}

export async function retirarPermiso(permisoId: string) {
  return cambiar("quitado", ({ quien }) => quitarPermiso(quien, permisoId));
}
