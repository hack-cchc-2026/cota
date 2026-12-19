"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cerrarPase, guardarPase, pedirPase, registrarFreno, registrarIngreso, renovarCodigo } from "@/lib/fiscalizacion/acceso";
import { anotarFallo, direccionDe, estaFrenada, INTENTOS } from "@/lib/fiscalizacion/freno";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Un fiscalizador entra con el código de la obra y el RUT del contratista. No pide permiso a
 * nadie: si los dos datos calzan, entra, y el ingreso queda registrado y avisado.
 */
export async function entrarAFiscalizar(datos: FormData) {
  // Cinco fallas desde la misma dirección en quince minutos y hay que esperar, aunque después
  // se escriban bien los datos.
  const direccion = direccionDe(await headers());
  if (estaFrenada(direccion)) redirect("/fiscalizacion?falla=espera");
  const [codigo, rut] = [datos.get("codigo"), datos.get("rut")];
  const pase = typeof codigo === "string" && typeof rut === "string" ? await pedirPase(codigo, rut) : null;
  if (!pase) {
    const frenada = anotarFallo(direccion);
    if (frenada) await registrarFreno(INTENTOS);
    redirect(`/fiscalizacion?falla=${frenada ? "espera" : "datos"}`);
  }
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
