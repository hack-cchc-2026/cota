import { periodoDe } from "@/agente/mes";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import type { Evento } from "@/prisma/generated/client";

/** Las retenciones aprobadas de un contrato marco que siguen retenidas, con el mes de cada una. */
export async function retencionesVigentes(contratoMarcoId: string) {
  const retenciones = await db.propuesta.findMany({
    where: { contratoMarcoId, tipo: "retencion", estado: "aprobada", liberadaEn: null },
    include: { evento: true, liberacion: { where: { estado: "pendiente" }, select: { id: true } } },
  });
  return retenciones.map(({ evento, liberacion, ...retencion }) => ({
    ...retencion,
    periodo: periodoDe(evento),
    liberacionPendiente: liberacion.length > 0,
  }));
}

/**
 * El contratista subió papeles del cierre y el agente ya los cruzó. Si con eso el mes quedó
 * sin nada pendiente y había plata retenida por ese mes, deja el evento para que el agente
 * proponga liberarla. Solo comprueba y encola: la liberación la decide una persona.
 */
export async function avisarSiSeRegularizo(evento: Pick<Evento, "id" | "tipo" | "datos" | "obraId">): Promise<number> {
  if (evento.tipo !== "cierre_de_mes_recibido") return 0;
  const { contratoMarcoId } = evento.datos as { contratoMarcoId?: string };
  const periodo = periodoDe(evento);
  if (!contratoMarcoId || !periodo) return 0;

  const retenidas = (await retencionesVigentes(contratoMarcoId)).filter(
    (retencion) => retencion.periodo === periodo && !retencion.liberacionPendiente,
  );
  if (retenidas.length === 0) return 0;
  const abiertos = await db.hallazgo.findMany({
    where: { contratoMarcoId, cruce: "practica_pago", estado: "abierto" },
    include: { evento: true },
  });
  if (abiertos.some((hallazgo) => periodoDe(hallazgo.evento) === periodo)) return 0;

  const obra = await db.obra.findUniqueOrThrow({ where: { id: evento.obraId }, select: { mandanteId: true } });
  let avisadas = 0;
  for (const retencion of retenidas) {
    // La clave lleva el evento que regularizó: si la liberación se rechaza y el contratista
    // vuelve a subir papeles, se puede proponer de nuevo; el mismo evento no la pide dos veces.
    const clave = `regularizada:${retencion.id}:${evento.id}`;
    if ((await db.evento.count({ where: { clave } })) > 0) continue;
    await encolar(
      db,
      {
        tipo: "retencion_regularizada",
        obraId: evento.obraId,
        porCuentaDe: { rol: "mandante", empresaId: obra.mandanteId },
        contratoMarcoId,
        periodo,
        propuestaId: retencion.id,
      },
      clave,
    );
    avisadas += 1;
  }
  return avisadas;
}
