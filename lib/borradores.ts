import { createHash } from "node:crypto";
import type { Prisma } from "@/prisma/generated/client";

/** Un borrador con espacios por llenar (`___`) todavía no se puede enviar a firma. */
export const tieneEspacios = (texto: string) => /_{3,}/.test(texto);

/**
 * Envía a firma un borrador que redactó el agente: lo marca, deja la firma del empleador
 * (simulada en la demo), le avisa al trabajador y lo anota. Devuelve false si otro envío
 * llegó antes. Quien llama ya comprobó que la persona puede hacerlo y que el documento es suyo.
 */
export async function enviarBorradorAFirma(
  tx: Prisma.TransactionClient,
  {
    documento,
    asignacion,
    usuarioId,
  }: {
    documento: { id: string; nombre: string; texto: string };
    asignacion: { id: string; trabajadorId: string; contratoMarcoId: string; contratoMarco: { obraId: string } };
    usuarioId: string;
  },
): Promise<boolean> {
  const { count } = await tx.documento.updateMany({
    where: { id: documento.id, enviadoAFirmaEn: null },
    data: { enviadoAFirmaEn: new Date() },
  });
  if (count === 0) return false;
  const referencia = { obraId: asignacion.contratoMarco.obraId, contratoMarcoId: asignacion.contratoMarcoId, asignacionId: asignacion.id };
  await tx.firmaElectronica.create({
    data: {
      documentoId: documento.id,
      firmante: "empleador",
      usuarioId,
      huella: createHash("sha256").update(documento.texto, "utf8").digest("hex"),
      simulada: true,
    },
  });
  await tx.aviso.upsert({
    where: { clave: `a-firma:${documento.id}` },
    update: {},
    create: {
      ...referencia,
      tipo: "aviso",
      paraTrabajadorId: asignacion.trabajadorId,
      asunto: "Tienes un documento para firmar",
      texto: `Tu empleador te envió «${documento.nombre}» para que lo leas y lo firmes en tu carpeta.`,
      clave: `a-firma:${documento.id}`,
    },
  });
  await tx.bitacora.create({
    data: { ...referencia, actor: "persona", usuarioId, accion: "enviar_a_firma", entrada: { documentoId: documento.id } },
  });
  return true;
}
