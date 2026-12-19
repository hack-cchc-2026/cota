"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Marca como leído un aviso del agente. Solo lo marca alguien de la empresa a la que va
 * dirigido: la constructora ve los avisos que recibió un contratista, pero no los lee por él.
 */
export async function marcarAvisoLeido(avisoId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  await db.aviso.updateMany({
    where: { AND: [{ id: avisoId, paraEmpresaId: quien.empresaId, leidoEn: null }, alcance(quien).avisos] },
    data: { leidoEn: new Date() },
  });
  revalidatePath("/", "layout");
}

const RESPUESTA_MINIMA = 10;

/**
 * La constructora le responde al trabajador que dijo haber trabajado un día que no aparece.
 * La respuesta le llega a su carpeta y la alerta queda leída. No crea ni cambia ningún día:
 * si corresponde, la ficha la corrige el contratista y la asistencia se vuelve a subir.
 */
export async function responderDiaFaltante(avisoId: string, datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  if (!puede(quien, "responder_reclamo")) return;
  const escrito = datos.get("respuesta");
  const respuesta = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
  if (respuesta.length < RESPUESTA_MINIMA) return;
  const alerta = await db.aviso.findFirst({
    where: {
      AND: [{ id: avisoId, paraEmpresaId: quien.empresaId, clave: { startsWith: "dia-faltante:" } }, alcance(quien).avisos],
    },
    include: { asignacion: { select: { id: true, trabajadorId: true, contratoMarcoId: true } } },
  });
  if (!alerta?.asignacion || !alerta.clave) return;
  const { asignacion, clave } = alerta;
  const fecha = clave.split(":").at(-1) ?? "";
  const referencia = { obraId: alerta.obraId, contratoMarcoId: asignacion.contratoMarcoId, asignacionId: asignacion.id };
  const paraEl = {
    ...referencia,
    tipo: "aviso" as const,
    paraTrabajadorId: asignacion.trabajadorId,
    asunto: `La constructora respondió tu reclamo por el ${fecha}`,
    texto: respuesta,
  };
  await db.$transaction([
    db.aviso.upsert({
      where: { clave: `${clave}:respuesta` },
      update: { texto: respuesta, leidoEn: null },
      create: { ...paraEl, clave: `${clave}:respuesta` },
    }),
    db.aviso.update({ where: { id: alerta.id }, data: { leidoEn: alerta.leidoEn ?? new Date() } }),
    db.bitacora.create({
      data: { ...referencia, actor: "persona", usuarioId: quien.usuarioId, accion: "responder_reclamo", entrada: { fecha, diaFaltante: true, respuesta } },
    }),
  ]);
  revalidatePath("/", "layout");
}
