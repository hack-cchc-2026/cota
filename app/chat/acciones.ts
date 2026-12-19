"use server";

import { chatDe, cumplirSolicitud, escribirEnElChat, type ChatDeLaObra } from "@/lib/chat";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Alguien de la constructora o el contratista escribe en una conversación. Con `alAgente`, o si
 * el texto nombra a «@agente», es una pregunta para él. Devuelve el chat al día.
 */
export async function enviarMensaje(contratoMarcoId: string, texto: string, alAgente = false): Promise<ChatDeLaObra> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  if (typeof contratoMarcoId === "string" && typeof texto === "string") {
    await escribirEnElChat(sesion.quien, sesion.nombre, contratoMarcoId, texto, alAgente === true);
  }
  return chatDe(sesion.quien);
}

/** La constructora da por cumplida una solicitud que el agente venía siguiendo. */
export async function marcarCumplida(mensajeId: string): Promise<ChatDeLaObra> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  if (typeof mensajeId === "string") await cumplirSolicitud(sesion.quien, mensajeId);
  return chatDe(sesion.quien);
}
