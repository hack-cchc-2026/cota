"use server";

import { redirect } from "next/navigation";
import { estaEnRevision } from "@/app/_ui/formato";
import { db } from "@/lib/db";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { Estado } from "@/lib/tipos";
import type { Falla } from "./fallas";

const MOTIVO_MINIMO = 15;

class Rechazo extends Error {
  constructor(public falla: Falla) {
    super(falla);
  }
}

const texto = (datos: FormData, campo: string) => {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
};

/** Corre el cambio y vuelve al legajo; si no se puede, vuelve con el motivo. */
async function conRechazo(asignacionId: string, cambio: () => Promise<void>): Promise<never> {
  const legajo = `/legajo/${encodeURIComponent(asignacionId)}`;
  try {
    await cambio();
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`${legajo}?falla=${error.falla}`);
  }
  redirect(legajo);
}

async function buscar(quien: Quien, asignacionId: string) {
  const ver = alcance(quien);
  const asignacion = await db.asignacion.findFirst({
    where: { AND: [{ id: asignacionId }, ver.asignaciones] },
    include: {
      contratoMarco: true,
      documentos: { where: ver.documentos, select: { creadoEn: true, origen: true } },
    },
  });
  if (!asignacion) throw new Rechazo("no_se_puede");
  return asignacion;
}

/** El administrativo de obra deja entrar al trabajador, o no. El agente solo lo propone. */
export async function decidirIngreso(asignacionId: string, decision: "aprobado" | "rechazado", datos: FormData) {
  const { quien } = await exigirUsuario("administrativo_obra");
  return conRechazo(asignacionId, async () => {
    if (!puede(quien, "aprobar_ingreso")) throw new Rechazo("no_se_puede");
    const asignacion = await buscar(quien, asignacionId);
    // Solo entra alguien con veredicto apto y sin documentos esperando revisión. Para dejar
    // entrar a un observado, primero se corrige el veredicto y se escribe por qué.
    const listo = asignacion.veredicto === "apto" && !estaEnRevision(asignacion);
    if (asignacion.ingreso !== "pendiente" || (decision === "aprobado" && !listo)) throw new Rechazo("no_se_puede");
    const motivo = texto(datos, "motivo");
    if (decision === "rechazado" && motivo.length < MOTIVO_MINIMO) throw new Rechazo("falta_motivo");

    const ahora = new Date();
    const obraId = asignacion.contratoMarco.obraId;
    const decidida = {
      estado: decision === "aprobado" ? "aprobada" : "rechazada",
      decididaPorId: quien.usuarioId,
      decididaEn: ahora,
      motivoDecision: motivo || null,
    } as const;
    const pendiente = { asignacionId: asignacion.id, tipo: "ingreso", estado: "pendiente" } as const;
    const propuestas = await db.propuesta.count({ where: pendiente });
    await db.$transaction([
      db.asignacion.update({ where: { id: asignacion.id }, data: { ingreso: decision, ingresoDecididoEn: ahora } }),
      // La decisión y su motivo quedan en la propuesta, que es lo que el contratista puede ver.
      // Si el agente no alcanzó a proponer (por ejemplo, tras una corrección), se deja igual.
      propuestas > 0
        ? db.propuesta.updateMany({ where: pendiente, data: decidida })
        : db.propuesta.create({
            data: {
              tipo: "ingreso",
              obraId,
              contratoMarcoId: asignacion.contratoMarcoId,
              asignacionId: asignacion.id,
              fundamento: asignacion.veredictoRazon ?? "",
              ...decidida,
            },
          }),
      db.bitacora.create({
        data: {
          obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: decision === "aprobado" ? "aprobar_ingreso" : "rechazar_ingreso",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: motivo ? { motivo } : undefined,
        },
      }),
    ]);
  });
}

/**
 * Una persona de la constructora cambia el veredicto y escribe por qué. La corrección queda
 * ligada a la obra y el agente la recibe como criterio en sus próximas revisiones.
 */
export async function corregirVeredicto(asignacionId: string, datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  return conRechazo(asignacionId, async () => {
    if (!puede(quien, "corregir_veredicto")) throw new Rechazo("no_se_puede");
    const asignacion = await buscar(quien, asignacionId);
    const nuevo = Estado.safeParse(texto(datos, "estado")).data;
    const motivo = texto(datos, "motivo");
    if (!nuevo || !asignacion.veredicto || estaEnRevision(asignacion)) throw new Rechazo("no_se_puede");
    if (nuevo === asignacion.veredicto) throw new Rechazo("mismo_veredicto");
    if (motivo.length < MOTIVO_MINIMO) throw new Rechazo("falta_motivo");

    const ahora = new Date();
    const obraId = asignacion.contratoMarco.obraId;
    // Si la persona lo deja apto, lo que el agente observó deja de estar pendiente.
    const descartar =
      nuevo === "apto"
        ? [
            db.hallazgo.updateMany({
              where: { asignacionId: asignacion.id, estado: "abierto" },
              data: { estado: "descartado", resueltoEn: ahora },
            }),
          ]
        : [];
    await db.$transaction([
      db.correccion.create({
        data: {
          obraId,
          asignacionId: asignacion.id,
          usuarioId: quien.usuarioId,
          estadoAnterior: asignacion.veredicto,
          estadoNuevo: nuevo,
          motivo,
        },
      }),
      db.asignacion.update({
        where: { id: asignacion.id },
        data: { veredicto: nuevo, veredictoRazon: motivo, veredictoEn: ahora },
      }),
      ...descartar,
      db.bitacora.create({
        data: {
          obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "corregir_veredicto",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: { estadoAnterior: asignacion.veredicto, estadoNuevo: nuevo, motivo },
        },
      }),
    ]);
  });
}
