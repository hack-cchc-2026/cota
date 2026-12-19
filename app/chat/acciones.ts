"use server";

import { chatDe, escribirEnElChat, type ChatDeLaObra } from "@/lib/chat";
import { exigirUsuario } from "@/lib/sesion";

/** Alguien de la constructora o el contratista escribe en una conversación. Devuelve el chat al día. */
export async function enviarMensaje(contratoMarcoId: string, texto: string): Promise<ChatDeLaObra> {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  if (typeof contratoMarcoId === "string" && typeof texto === "string") {
    await escribirEnElChat(sesion.quien, sesion.nombre, contratoMarcoId, texto);
  }
  return chatDe(sesion.quien);
}
