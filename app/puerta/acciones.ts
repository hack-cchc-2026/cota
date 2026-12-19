"use server";

import { consultarEntrada, type RespuestaDeLaPuerta } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export type Consulta = { rut: string; respuestas: RespuestaDeLaPuerta[] | null } | null;

/**
 * La pregunta de la puerta. El RUT viaja en el cuerpo del pedido y no en la dirección, para
 * que no quede en el historial ni en los registros del servidor. Solo lee.
 */
export async function consultar(_anterior: Consulta, datos: FormData): Promise<Consulta> {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  const escrito = datos.get("rut");
  const rut = typeof escrito === "string" ? escrito.trim().slice(0, 20) : "";
  if (!rut) return null;
  return { rut, respuestas: await consultarEntrada(alcance(quien), rut) };
}
