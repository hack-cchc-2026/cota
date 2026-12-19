"use server";

import { redirect } from "next/navigation";
import { aceptarTrabajadorNuevo, confirmarCarpeta, RechazoDeCarpeta } from "@/lib/carpetas/ordenar";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Agrega de una vez a todas las personas nuevas que el agente encontró en la carpeta y la da
 * por buena. Cada RUT se valida igual que al agregarlas de a una: solo entra quien tiene
 * archivos suyos en esta carpeta.
 */
export async function agregarATodos(carpetaId: string, ruts: string[]) {
  const { quien } = await exigirUsuario("contratista");
  const destino = new URLSearchParams({ carpeta: carpetaId });
  for (const rut of ruts.slice(0, 50)) {
    try {
      await aceptarTrabajadorNuevo(quien, carpetaId, rut);
    } catch (error) {
      if (!(error instanceof RechazoDeCarpeta)) throw error;
      destino.set("falla", error.falla);
    }
  }
  if (!destino.has("falla")) await confirmarCarpeta(quien, carpetaId);
  redirect(`/contratista/carpeta?${destino}`);
}
