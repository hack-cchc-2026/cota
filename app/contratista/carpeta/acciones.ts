"use server";

import { redirect } from "next/navigation";
import { recibirCarpeta } from "@/lib/carpetas";
import { aceptarTrabajadorNuevo, confirmarCarpeta, moverArchivo, RechazoDeCarpeta } from "@/lib/carpetas/ordenar";
import { Rechazo } from "@/lib/documentos";
import { exigirUsuario } from "@/lib/sesion";

const RUTA = "/contratista/carpeta";
const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
};

/** El formulario trae `contratoMarcoId`, `archivos` (varios) y el campo oculto `envio`. */
export async function subirCarpeta(datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  let carpetaId: string | null;
  try {
    carpetaId = await recibirCarpeta(quien, texto(datos, "contratoMarcoId"), datos);
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`${RUTA}?falla=${error.falla}`);
  }
  redirect(carpetaId ? `${RUTA}?carpeta=${carpetaId}` : RUTA);
}

async function ordenar(carpetaId: string, cambio: (quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"]) => Promise<void>): Promise<never> {
  const { quien } = await exigirUsuario("contratista");
  const destino = new URLSearchParams({ carpeta: carpetaId });
  try {
    await cambio(quien);
  } catch (error) {
    if (!(error instanceof RechazoDeCarpeta)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`${RUTA}?${destino}`);
}

export async function confirmar(carpetaId: string) {
  return ordenar(carpetaId, (quien) => confirmarCarpeta(quien, carpetaId));
}

/** El formulario trae `asignacionId` (vacío: no es de nadie) y `motivo`. */
export async function mover(carpetaId: string, documentoId: string, datos: FormData) {
  return ordenar(carpetaId, (quien) => moverArchivo(quien, documentoId, texto(datos, "asignacionId") || null, datos.get("motivo")));
}

export async function aceptarNuevo(carpetaId: string, rut: string) {
  return ordenar(carpetaId, (quien) => aceptarTrabajadorNuevo(quien, carpetaId, rut));
}
