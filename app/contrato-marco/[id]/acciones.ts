"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Una parte confirma las reglas que el agente extrajo del contrato marco. Cada parte confirma
 * por la suya: la constructora no confirma por el contratista ni al revés. Si se sube otro
 * contrato, el agente borra las dos confirmaciones y se confirma de nuevo.
 */
export async function confirmarReglas(contratoMarcoId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "contratista");
  const destino = `/contrato-marco/${encodeURIComponent(contratoMarcoId)}`;
  if (!puede(quien, "confirmar_reglas")) redirect(`${destino}?falla=no_existe`);
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] },
  });
  if (!marco) redirect(`${destino}?falla=no_existe`);
  if (marco.reglas === null) redirect(`${destino}?falla=sin_reglas`);

  const campo = quien.rol === "contratista" ? "reglasConfirmadasPorContratistaEn" : "reglasConfirmadasPorMandanteEn";
  // Solo la primera confirmación de cada parte queda anotada.
  const { count } = await db.contratoMarco.updateMany({
    where: { id: marco.id, [campo]: null },
    data: { [campo]: new Date() },
  });
  if (count > 0) {
    await db.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "confirmar_reglas",
        contratoMarcoId: marco.id,
        entrada: { parte: quien.rol === "contratista" ? "contratista" : "mandante" },
      },
    });
  }
  redirect(destino);
}
