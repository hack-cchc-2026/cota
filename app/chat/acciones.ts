"use server";

import { recibirCarpeta } from "@/lib/carpetas";
import { anunciarCarpeta, chatDe, cumplirSolicitud, escribirEnElChat, type ChatDeLaObra } from "@/lib/chat";
import { Rechazo } from "@/lib/documentos";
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

/**
 * El contratista sube desde el chat la carpeta de sus trabajadores: archivos sueltos o un .zip,
 * en el campo `archivos`. Es la misma carga de «Cargar una carpeta»: el agente la lee, la ordena
 * y espera la confirmación antes de crear a nadie. Devuelve el chat al día, o por qué no se pudo.
 */
export async function subirCarpetaAlChat(contratoMarcoId: string, datos: FormData): Promise<ChatDeLaObra | { falla: string }> {
  const sesion = await exigirUsuario("contratista");
  try {
    const carpetaId = await recibirCarpeta(sesion.quien, contratoMarcoId, datos);
    if (carpetaId) await anunciarCarpeta(sesion.quien, sesion.nombre, contratoMarcoId, carpetaId);
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    return { falla: error.message };
  }
  return chatDe(sesion.quien);
}
