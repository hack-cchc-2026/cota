"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { borrar } from "@/lib/almacen";
import { comoDia, enPlazoDelMarco, esDiaUsable, recibirMarcas, RechazoDelDia } from "@/lib/dia";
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

/** Conecta o desconecta el sistema de asistencia de la obra. Conectada, la obra acepta marcas por /api/asistencia. */
export async function conectarAsistencia(obraId: string, conectar: boolean) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  if (!puede(quien, "conectar_asistencia")) redirect("/asistencia");
  const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] } });
  if (!obra) redirect("/asistencia?falla=no_existe");
  await db.$transaction([
    db.obra.update({ where: { id: obra.id }, data: { asistenciaConectadaEn: conectar ? new Date() : null } }),
    db.bitacora.create({
      data: {
        obraId: obra.id,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: conectar ? "conectar_asistencia" : "desconectar_asistencia",
      },
    }),
  ]);
  redirect(`/asistencia?obra=${obra.id}`);
}

/**
 * Simulado: hace de torniquete para un día. Manda una marca por cada persona con ingreso
 * aprobado, por el mismo camino que usaría el sistema de la obra. Sirve para mostrar la
 * conexión sin un equipo de verdad.
 */
export async function simularMarcas(obraId: string, fecha: string) {
  const { quien } = await exigirUsuario("administrador_obra", "administrativo_obra");
  const destino = new URLSearchParams({ obra: obraId, fecha });
  try {
    if (!puede(quien, "conectar_asistencia")) throw new RechazoDelDia("no_existe");
    const ver = alcance(quien);
    const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, ver.obras] } });
    if (!obra) throw new RechazoDelDia("no_existe");
    if (!obra.asistenciaConectadaEn) throw new RechazoDelDia("no_conectada");
    if (!esDiaUsable(fecha)) throw new RechazoDelDia("fecha_invalida");
    const habilitados = await db.asignacion.findMany({
      where: { AND: [{ contratoMarco: { obraId: obra.id }, ingreso: "aprobado" }, ver.asignaciones] },
      include: { trabajador: true, contratoMarco: true },
      orderBy: { trabajador: { nombre: "asc" } },
    });
    const presentes = habilitados.filter((a) => a.trabajador.rut && enPlazoDelMarco(a.contratoMarco, fecha));
    if (presentes.length === 0) throw new RechazoDelDia("nadie_habilitado");
    // Las marcas de un día viven en una sola hoja: una simulación no pisa las de verdad.
    const yaLlegaron = await db.documento.findUnique({ where: { id: `marcas-${obra.id}-${fecha}` }, select: { nombre: true } });
    if (yaLlegaron && yaLlegaron.nombre !== MARCAS_SIMULADAS) throw new RechazoDelDia("ya_hay_marcas");
    const minutos = (base: number, indice: number) => {
      const total = base + ((indice * 7) % 16);
      return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
    };
    await recibirMarcas(
      obra,
      {
        fecha,
        marcas: presentes.map(({ trabajador }, indice) => ({
          rut: trabajador.rut!,
          nombre: trabajador.nombre,
          entrada: minutos(7 * 60 + 45, indice),
          salida: minutos(17 * 60 + 30, indice),
        })),
      },
      { nombre: MARCAS_SIMULADAS, usuarioId: quien.usuarioId },
    );
  } catch (error) {
    if (!(error instanceof RechazoDelDia)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/asistencia?${destino}`);
}

const RESPUESTA_MINIMA = 10;
const MARCAS_SIMULADAS = "Marcas del sistema de asistencia (simuladas)";

/**
 * Alguien de la constructora le contesta a un trabajador que dijo que su día no calza. La
 * respuesta le llega a su carpeta y queda junto al día. No cambia lo registrado: si hay que
 * corregirlo, se corrige la ficha o se sube la asistencia que corresponde.
 */
export async function responderReclamo(registroId: string, datos: FormData) {
  const { quien, nombre } = await exigirUsuario("administrador_obra", "administrativo_obra");
  if (!puede(quien, "responder_reclamo")) redirect("/asistencia");
  const registro = await db.registroDia.findFirst({
    where: { AND: [{ id: registroId, confirmacion: "no_calza" }, alcance(quien).registrosDia] },
    include: { asignacion: { select: { id: true, contratoMarcoId: true, trabajadorId: true } }, obra: { select: { nombre: true } } },
  });
  if (!registro?.asignacion) redirect("/asistencia?falla=sin_reclamo");
  const { asignacion } = registro;
  const fecha = registro.fecha.toISOString().slice(0, 10);
  const destino = new URLSearchParams({ obra: registro.obraId, fecha });
  const escrito = datos.get("respuesta");
  const respuesta = typeof escrito === "string" ? escrito.trim().slice(0, 1000) : "";
  if (respuesta.length < RESPUESTA_MINIMA) {
    destino.set("falla", "falta_respuesta");
    redirect(`/asistencia?${destino}`);
  }

  const referencia = { obraId: registro.obraId, contratoMarcoId: asignacion.contratoMarcoId, asignacionId: asignacion.id };
  const clave = `reclamo-respondido:${registro.id}`;
  const aviso = {
    asunto: `Te respondieron por el día ${fecha}`,
    texto: `Dijiste que el día ${fecha} en ${registro.obra.nombre} no calza. ${nombre}, de la constructora, te responde:\n\n«${respuesta}»`,
  };
  await db.$transaction([
    db.registroDia.update({ where: { id: registro.id }, data: { respuestaReclamo: respuesta, reclamoRespondidoEn: new Date() } }),
    db.aviso.upsert({
      where: { clave },
      update: { ...aviso, leidoEn: null },
      create: { ...referencia, ...aviso, tipo: "aviso", paraTrabajadorId: asignacion.trabajadorId, clave },
    }),
    // El escalamiento que generó el reclamo queda atendido.
    db.aviso.updateMany({ where: { clave: `dia-no-calza:${registro.id}`, leidoEn: null }, data: { leidoEn: new Date() } }),
    db.bitacora.create({
      data: { ...referencia, actor: "persona", usuarioId: quien.usuarioId, accion: "responder_reclamo", entrada: { registroDiaId: registro.id, fecha } },
    }),
  ]);
  redirect(`/asistencia?${destino}`);
}
