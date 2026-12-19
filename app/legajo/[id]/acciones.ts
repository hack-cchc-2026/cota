"use server";

import { createHash, randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { reintentar, ultimaRevision } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { estaEnRevision } from "@/lib/revision";
import { exigirUsuario } from "@/lib/sesion";
import { Estado } from "@/lib/tipos";
import { tieneEspacios, type Falla } from "./fallas";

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
    // Un ingreso rechazado o retirado se puede aprobar después, si sigue apto: quien se
    // equivocó al rechazar no queda sin salida.
    const decidible = asignacion.ingreso === "pendiente" || (asignacion.ingreso === "rechazado" && decision === "aprobado");
    if (!decidible || (decision === "aprobado" && !listo)) throw new Rechazo("no_se_puede");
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
      // El trabajador se entera en su carpeta. El motivo de un rechazo es para su empleador.
      db.aviso.create({
        data: {
          tipo: "aviso",
          obraId,
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          paraTrabajadorId: asignacion.trabajadorId,
          ...(decision === "aprobado"
            ? { asunto: "Ya puedes entrar a la obra", texto: "La constructora aprobó tu ingreso. Desde ahora, los días que trabajes aparecen en «Mis días» para que los confirmes." }
            : { asunto: "Tu ingreso a la obra no fue aprobado", texto: "La constructora no aprobó tu ingreso por ahora. Tu empleador conoce el motivo y lo que hay que corregir." }),
        },
      }),
    ]);
  });
}

/**
 * El administrativo de obra le retira el ingreso a alguien que ya lo tenía aprobado: desde ese
 * momento, si marca en la obra, el cruce del día lo muestra como alguien sin ingreso. El motivo
 * le llega al contratista. Con documentos nuevos vuelve a quedar por decidir.
 */
export async function retirarIngreso(asignacionId: string, datos: FormData) {
  const { quien } = await exigirUsuario("administrativo_obra");
  return conRechazo(asignacionId, async () => {
    if (!puede(quien, "aprobar_ingreso")) throw new Rechazo("no_se_puede");
    const asignacion = await db.asignacion.findFirst({
      where: { AND: [{ id: asignacionId, ingreso: "aprobado" }, alcance(quien).asignaciones] },
      include: { contratoMarco: true, trabajador: { select: { nombre: true } } },
    });
    if (!asignacion) throw new Rechazo("no_se_puede");
    const motivo = texto(datos, "motivo");
    if (motivo.length < MOTIVO_MINIMO) throw new Rechazo("falta_por_que");

    const ahora = new Date();
    const { obraId, contratistaId } = asignacion.contratoMarco;
    const referencia = { obraId, contratoMarcoId: asignacion.contratoMarcoId, asignacionId: asignacion.id };
    await db.$transaction([
      db.asignacion.update({ where: { id: asignacion.id }, data: { ingreso: "rechazado", ingresoDecididoEn: ahora } }),
      // Igual que al rechazar un ingreso: la decisión y su motivo quedan donde el contratista los ve.
      db.propuesta.create({
        data: {
          ...referencia,
          tipo: "ingreso",
          fundamento: asignacion.veredictoRazon ?? "",
          estado: "rechazada",
          decididaPorId: quien.usuarioId,
          decididaEn: ahora,
          motivoDecision: motivo,
        },
      }),
      db.aviso.create({
        data: {
          ...referencia,
          tipo: "aviso",
          paraEmpresaId: contratistaId,
          asunto: `${asignacion.trabajador.nombre} ya no puede entrar a la obra`,
          texto: `La constructora le retiró el ingreso a ${asignacion.trabajador.nombre}.\n\nMotivo: «${motivo}»\n\nCuando suba los documentos que lo corrigen, su ingreso vuelve a quedar por decidir.`,
        },
      }),
      db.aviso.create({
        data: {
          ...referencia,
          tipo: "aviso",
          paraTrabajadorId: asignacion.trabajadorId,
          asunto: "Por ahora no puedes entrar a la obra",
          texto: "La constructora retiró tu ingreso. Tu empleador conoce el motivo y lo que hay que corregir.",
        },
      }),
      db.bitacora.create({
        data: { ...referencia, actor: "persona", usuarioId: quien.usuarioId, accion: "retirar_ingreso", entrada: { motivo } },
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
    // Si la persona lo deja apto, lo que el agente observó en sus papeles deja de estar pendiente
    // (lo del día y lo del mes sigue abierto), y un ingreso rechazado vuelve a quedar por decidir.
    const descartar =
      nuevo === "apto"
        ? [
            db.hallazgo.updateMany({
              where: { asignacionId: asignacion.id, estado: "abierto", cruce: "papel_papel" },
              data: { estado: "descartado", resueltoEn: ahora },
            }),
            db.asignacion.updateMany({
              where: { id: asignacion.id, ingreso: "rechazado" },
              data: { ingreso: "pendiente", ingresoDecididoEn: null },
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

/**
 * Cuando el agente no pudo terminar de revisar a un trabajador (se cortó la conexión con el
 * modelo, por ejemplo), cualquiera que vea el legajo le pide que lo revise de nuevo.
 */
export async function reintentarRevision(asignacionId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  await conRechazo(asignacionId, async () => {
    const asignacion = await buscar(quien, asignacionId);
    const revision = await ultimaRevision(asignacion.contratoMarco.obraId, asignacion.id);
    if (!revision?.noTermino || !(await reintentar(revision.id))) throw new Rechazo("no_se_puede");
    await db.bitacora.create({
      data: {
        obraId: asignacion.contratoMarco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "reintentar_revision",
        contratoMarcoId: asignacion.contratoMarcoId,
        asignacionId: asignacion.id,
        entrada: { eventoId: revision.id },
      },
    });
  });
}

/**
 * El contratista le crea un enlace nuevo a su trabajador: el anterior deja de servir y las
 * sesiones abiertas con él se cierran. Sirve cuando el enlace se perdió o llegó a otra persona.
 */
export async function renovarEnlace(asignacionId: string) {
  const { quien } = await exigirUsuario("contratista");
  await conRechazo(asignacionId, async () => {
    if (!puede(quien, "cargar_trabajador")) throw new Rechazo("no_se_puede");
    const asignacion = await buscar(quien, asignacionId);
    await db.$transaction([
      db.trabajador.update({
        where: { id: asignacion.trabajadorId },
        data: { enlace: randomBytes(18).toString("base64url") },
      }),
      db.bitacora.create({
        data: {
          obraId: asignacion.contratoMarco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "renovar_enlace",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
        },
      }),
    ]);
  });
}

const TEXTO_MINIMO = 200;

/**
 * El contratista completa un borrador del agente antes de enviarlo a firma: el agente deja en
 * blanco lo que no sabe (el sueldo, una fecha, quién representa a la empresa) y no lo inventa.
 * Solo se cambia mientras nadie lo ha firmado.
 */
export async function completarBorrador(asignacionId: string, documentoId: string, datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  await conRechazo(asignacionId, async () => {
    if (!puede(quien, "enviar_a_firma")) throw new Rechazo("no_se_puede");
    const asignacion = await buscar(quien, asignacionId);
    const valor = datos.get("texto");
    const texto = typeof valor === "string" ? valor.replaceAll("\r\n", "\n").trim() : "";
    if (texto.length < TEXTO_MINIMO) throw new Rechazo("texto_corto");
    const { count } = await db.documento.updateMany({
      where: {
        AND: [
          { id: documentoId, asignacionId: asignacion.id, origen: "redactado", enviadoAFirmaEn: null, firmas: { none: {} } },
          alcance(quien).documentos,
        ],
      },
      data: { texto },
    });
    if (count === 0) throw new Rechazo("no_es_borrador");
    await db.bitacora.create({
      data: {
        obraId: asignacion.contratoMarco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "completar_borrador",
        contratoMarcoId: asignacion.contratoMarcoId,
        asignacionId: asignacion.id,
        entrada: { documentoId, quedanEspacios: tieneEspacios(texto) },
      },
    });
  });
}

/**
 * El contratista aprueba enviar a firma un borrador que redactó el agente (un anexo, por
 * ejemplo). Desde ahí el documento ya no se cambia, firma el empleador y el trabajador lo ve
 * en su carpeta. La firma es simulada en la demostración.
 */
export async function enviarAFirma(asignacionId: string, documentoId: string) {
  const { quien } = await exigirUsuario("contratista");
  await conRechazo(asignacionId, async () => {
    if (!puede(quien, "enviar_a_firma")) throw new Rechazo("no_se_puede");
    const asignacion = await buscar(quien, asignacionId);
    const documento = await db.documento.findFirst({
      where: { AND: [{ id: documentoId, asignacionId: asignacion.id }, alcance(quien).documentos] },
    });
    if (!documento || documento.origen !== "redactado" || documento.enviadoAFirmaEn || !documento.texto) {
      throw new Rechazo("no_es_borrador");
    }
    if (tieneEspacios(documento.texto)) throw new Rechazo("faltan_espacios");
    await db.$transaction(async (tx) => {
      const { count } = await tx.documento.updateMany({
        where: { id: documento.id, enviadoAFirmaEn: null },
        data: { enviadoAFirmaEn: new Date() },
      });
      if (count === 0) throw new Rechazo("no_es_borrador");
      await tx.firmaElectronica.create({
        data: {
          documentoId: documento.id,
          firmante: "empleador",
          usuarioId: quien.usuarioId,
          huella: createHash("sha256").update(documento.texto!, "utf8").digest("hex"),
          simulada: true,
        },
      });
      await tx.aviso.create({
        data: {
          tipo: "aviso",
          obraId: asignacion.contratoMarco.obraId,
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          paraTrabajadorId: asignacion.trabajadorId,
          asunto: "Tienes un documento para firmar",
          texto: `Tu empleador te envió «${documento.nombre}» para que lo leas y lo firmes en tu carpeta.`,
          clave: `a-firma:${documento.id}`,
        },
      });
      await tx.bitacora.create({
        data: {
          obraId: asignacion.contratoMarco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "enviar_a_firma",
          contratoMarcoId: asignacion.contratoMarcoId,
          asignacionId: asignacion.id,
          entrada: { documentoId: documento.id },
        },
      });
    });
  });
}
