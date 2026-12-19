import type { Prisma } from "@/prisma/generated/client";

type Referencia = { id: string; trabajadorId: string; contratoMarcoId: string; contratoMarco: { obraId: string } };

/**
 * Un aviso con la misma clave se actualiza en vez de repetirse, y lo que decía se pierde. Antes de
 * actualizarlo queda en la bitácora lo que decía, para que la constancia de lo que el trabajador
 * escribió o firmó no se destruya.
 */
export async function guardarAvisoAnterior(tx: Prisma.TransactionClient, clave: string, asignacion: Referencia) {
  const anterior = await tx.aviso.findUnique({ where: { clave } });
  if (!anterior) return;
  await tx.bitacora.create({
    data: {
      obraId: asignacion.contratoMarco.obraId,
      actor: "trabajador",
      trabajadorId: asignacion.trabajadorId,
      accion: "reemplazar_aviso",
      contratoMarcoId: asignacion.contratoMarcoId,
      asignacionId: asignacion.id,
      entrada: {
        clave,
        anterior: { asunto: anterior.asunto, texto: anterior.texto, creadoEn: anterior.creadoEn, leidoEn: anterior.leidoEn },
      },
    },
  });
}
