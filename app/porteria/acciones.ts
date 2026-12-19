"use server";

import { preguntarEnPorteria, registroDeHoy, type FilaDePorteria, type RespuestaDePorteria } from "@/lib/porteria";
import { exigirUsuario } from "@/lib/sesion";

export type Pregunta = { respuesta: RespuestaDePorteria | null; registro: FilaDePorteria[] };

const ROLES = ["portero", "administrador_obra", "administrativo_obra"] as const;

/** La pregunta escrita: nombre o RUT. El texto viaja en el cuerpo, no en la dirección. */
export async function preguntarEscrito(obraId: string, texto: string): Promise<Pregunta> {
  const { quien } = await exigirUsuario(...ROLES);
  const limpio = texto.trim().slice(0, 300);
  const respuesta = limpio ? await preguntarEnPorteria(quien, obraId, limpio, "escrito") : null;
  return { respuesta, registro: await registroDeHoy(quien, obraId) };
}

/** La pregunta ya transcrita en el navegador, cuando el servidor no tiene voz. */
export async function preguntarDicho(obraId: string, texto: string): Promise<Pregunta> {
  const { quien } = await exigirUsuario(...ROLES);
  const limpio = texto.trim().slice(0, 300);
  const respuesta = limpio ? await preguntarEnPorteria(quien, obraId, limpio, "voz") : null;
  return { respuesta, registro: await registroDeHoy(quien, obraId) };
}

export async function registro(obraId: string): Promise<FilaDePorteria[]> {
  const { quien } = await exigirUsuario(...ROLES);
  return registroDeHoy(quien, obraId);
}
