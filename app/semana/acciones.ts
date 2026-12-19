"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { exigirUsuario } from "@/lib/sesion";

/** Un resumen en curso tarda un par de minutos: mientras tanto no se pide otro igual. */
const ESPERA_ENTRE_RESUMENES = 5 * 60_000;

/**
 * Pide el resumen de la semana sin esperar al viernes. Solo deja el evento: el proceso de fondo
 * corre al agente. La constructora recibe el de toda la obra y cada contratista el suyo; un
 * contratista que lo pide recibe solo el suyo.
 */
export async function pedirResumen(obraId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const obra = puede(quien, "pedir_resumen_semanal")
    ? await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] } })
    : null;
  if (!obra) redirect("/semana?falla=no_existe");
  const porCuentaDe =
    quien.rol === "contratista"
      ? ({ rol: "contratista", empresaId: quien.empresaId } as const)
      : ({ rol: "mandante", empresaId: obra.mandanteId } as const);
  const enCurso = await db.evento.count({
    where: {
      tipo: "resumen_semanal",
      obraId: obra.id,
      porCuentaDeEmpresaId: porCuentaDe.empresaId,
      estado: { in: ["pendiente", "en_proceso"] },
      creadoEn: { gt: new Date(Date.now() - ESPERA_ENTRE_RESUMENES) },
    },
  });
  if (enCurso > 0) redirect("/semana?falla=en_curso");
  const fecha = fechaEnChile();
  await db.$transaction(async (tx) => {
    await encolar(tx, { tipo: "resumen_semanal", obraId: obra.id, porCuentaDe, fecha }, `semana:${obra.id}:${porCuentaDe.empresaId}:${Date.now()}`);
    // La bitácora de la constructora no muestra lo que hace un contratista con su propia cuenta.
    if (porCuentaDe.rol === "mandante") {
      await tx.bitacora.create({
        data: { obraId: obra.id, actor: "persona", usuarioId: quien.usuarioId, accion: "pedir_resumen_semanal", entrada: { fecha } },
      });
    }
  });
  redirect("/semana?pedido=1");
}
