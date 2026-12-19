"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { borrar } from "@/lib/almacen";
import { comoDia, enPlazoDelMarco, esDiaUsable, RechazoDelDia } from "@/lib/dia";
import { archivosDe, Rechazo, recibir } from "@/lib/documentos";
import { encolar } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * El administrativo sube la asistencia de un día: la foto del libro de un contratista o el
 * archivo de toda la obra. La web solo guarda y deja el evento: quien la lee y la cruza con
 * las fichas es el agente, después.
 */
export async function subirAsistencia(datos: FormData) {
  const sesion = await exigirUsuario("administrativo_obra");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const destino = new URLSearchParams({ obra: texto("obraId"), fecha: texto("fecha") });

  try {
    await guardar(sesion.quien, texto, datos);
  } catch (error) {
    if (!(error instanceof RechazoDelDia) && !(error instanceof Rechazo)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/asistencia?${destino}`);
}

async function guardar(
  quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"],
  texto: (campo: string) => string,
  datos: FormData,
) {
  if (!puede(quien, "cargar_asistencia")) throw new RechazoDelDia("no_existe");
  const ver = alcance(quien);
  const fecha = texto("fecha");
  if (!esDiaUsable(fecha)) throw new RechazoDelDia("fecha_invalida");

  const obra = await db.obra.findFirst({ where: { AND: [{ id: texto("obraId") }, ver.obras] } });
  if (!obra) throw new RechazoDelDia("no_existe");
  // Con contrato marco es el libro de ese contratista; sin él, el archivo de toda la obra.
  const contratoMarcoId = texto("contratoMarcoId");
  const marco = contratoMarcoId
    ? await db.contratoMarco.findFirst({
        where: { AND: [{ id: contratoMarcoId, obraId: obra.id }, ver.contratosMarco] },
        include: { contratista: true },
      })
    : null;
  if (contratoMarcoId && !marco) throw new RechazoDelDia("no_existe");
  // El libro vale dentro del plazo de ese contratista; el archivo de la obra, si algún contrato marco corre ese día.
  const vigentes = marco
    ? [marco]
    : await db.contratoMarco.findMany({ where: { AND: [{ obraId: obra.id }, ver.contratosMarco] } });
  if (!vigentes.some((m) => enPlazoDelMarco(m, fecha))) throw new RechazoDelDia("fuera_de_plazo");

  const [archivo] = archivosDe(datos, "archivo");
  if (!archivo) throw new RechazoDelDia("sin_archivo");
  const subido = await recibir(archivo, {
    tipo: "asistencia",
    nombre: marco ? `Libro de asistencia de ${marco.contratista.razonSocial}` : "Asistencia de la obra",
  });

  await db.$transaction(async (tx) => {
    await tx.documento.create({
      data: { ...subido, obraId: obra.id, contratoMarcoId: marco?.id, fecha: comoDia(fecha), subidoPorId: quien.usuarioId },
    });
    await encolar(tx, {
      tipo: "asistencia_recibida",
      obraId: obra.id,
      porCuentaDe: { rol: "mandante", empresaId: obra.mandanteId },
      documentoId: subido.id,
      fecha,
    });
    await tx.bitacora.create({
      data: {
        obraId: obra.id,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "subir_asistencia",
        contratoMarcoId: marco?.id,
        entrada: { documentoId: subido.id, fecha },
      },
    });
  });
}

/**
 * Quita una hoja subida por error: la de otro día, o un archivo que no era la asistencia. Solo
 * sale si no dejó ninguna marca; una hoja ya cruzada es parte del registro del día y se queda.
 */
export async function quitarAsistencia(documentoId: string) {
  const { quien } = await exigirUsuario("administrativo_obra");
  if (!puede(quien, "cargar_asistencia")) redirect("/asistencia");
  const documento = await db.documento.findFirst({
    where: { AND: [{ id: documentoId, tipo: "asistencia" }, alcance(quien).documentos] },
  });
  if (!documento?.obraId || !documento.fecha) redirect("/asistencia?falla=no_existe");
  const destino = new URLSearchParams({ obra: documento.obraId, fecha: documento.fecha.toISOString().slice(0, 10) });

  const quitada = await db.$transaction(async (tx) => {
    const conMarcas = await tx.registroDia.count({ where: { asistenciaDocumentoId: documento.id } });
    const pendiente = await tx.evento.count({
      where: { tipo: "asistencia_recibida", estado: { in: ["pendiente", "en_proceso"] }, datos: { path: ["documentoId"], equals: documento.id } },
    });
    if (conMarcas > 0 || pendiente > 0) return false;
    await tx.documento.delete({ where: { id: documento.id } });
    await tx.bitacora.create({
      data: {
        obraId: documento.obraId!,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "quitar_asistencia",
        contratoMarcoId: documento.contratoMarcoId,
        entrada: { documentoId: documento.id, nombre: documento.nombre, fecha: destino.get("fecha") },
      },
    });
    return true;
  });
  if (quitada) await borrar(documento.ruta);
  else destino.set("falla", "hoja_con_marcas");
  redirect(`/asistencia?${destino}`);
}
