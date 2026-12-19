"use server";

import { redirect } from "next/navigation";
import { cerrarPase, guardarPase, pedirPase, registrarIngreso, renovarCodigo } from "@/lib/fiscalizacion/acceso";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Un fiscalizador entra con el código de la obra y el RUT del contratista. No pide permiso a
 * nadie: si los dos datos calzan, entra, y el ingreso queda registrado y avisado.
 */
export async function entrarAFiscalizar(datos: FormData) {
  const [codigo, rut] = [datos.get("codigo"), datos.get("rut")];
  const pase = typeof codigo === "string" && typeof rut === "string" ? await pedirPase(codigo, rut) : null;
  if (!pase) redirect("/fiscalizacion?falla=1");
  await guardarPase(pase);
  await registrarIngreso(pase);
  redirect("/fiscalizacion/dt");
}

export async function salirDeFiscalizar() {
  await cerrarPase();
  redirect("/fiscalizacion");
}

/** El administrador de obra cambia el código de fiscalización de una obra suya. */
export async function renovarCodigoDeObra(obraId: string) {
  const sesion = await exigirUsuario("administrador_obra");
  await renovarCodigo(sesion.quien, obraId);
  redirect(`/fiscalizacion/${obraId}/codigo`);
}
