"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { archivosDe, codigoDePapel, descartar, Rechazo, rechazarAntecedentes, recibirTodos } from "@/lib/documentos";
import { claveDeEnvio, encolar, yaLlego } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { formatearRut, PAPELES_EXIGIDOS } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { codigoDeEnlace } from "@/lib/sesion/firma";

/**
 * El contratista carga un trabajador nuevo con su legajo, o agrega documentos a uno que ya
 * tiene. La web solo guarda y deja el evento: quien revisa es el agente, después.
 */
export async function enviarDocumentos(datos: FormData) {
  const sesion = await exigirUsuario("contratista");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const asignacionId = texto("asignacionId");

  try {
    await guardar(sesion.quien, asignacionId, texto, datos);
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    const parametros = new URLSearchParams({ falla: error.falla });
    if (asignacionId) parametros.set("asignacion", asignacionId);
    redirect(`/contratista/cargar?${parametros}`);
  }
  redirect("/contratista");
}

async function guardar(
  quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"],
  asignacionId: string,
  texto: (campo: string) => string,
  datos: FormData,
) {
  if (!puede(quien, "cargar_trabajador")) throw new Rechazo("no_existe");
  const envio = claveDeEnvio(datos);
  if (await yaLlego(envio)) return;
  const ver = alcance(quien);

  const existente = asignacionId
    ? await db.asignacion.findFirst({
        where: { AND: [{ id: asignacionId }, ver.asignaciones] },
        include: { contratoMarco: true },
      })
    : null;
  if (asignacionId && !existente) throw new Rechazo("no_existe");
  const marco =
    existente?.contratoMarco ??
    (await db.contratoMarco.findFirst({ where: { AND: [{ id: texto("contratoMarcoId") }, ver.contratosMarco] } }));
  if (!marco) throw new Rechazo("no_existe");

  const nombre = texto("nombre");
  const rut = formatearRut(texto("rut"));
  if (!existente && !nombre) throw new Rechazo("falta_nombre");
  if (!existente && !rut) throw new Rechazo("rut_invalido");

  const contratos = archivosDe(datos, "contrato");
  const anexos = archivosDe(datos, "anexo");
  const papeles = PAPELES_EXIGIDOS.flatMap((papel, indice) =>
    archivosDe(datos, `papel-${indice}`).map((archivo) => ({ archivo, papel })),
  );
  if (!existente && contratos.length === 0) throw new Rechazo("sin_contrato");
  if (contratos.length + anexos.length + papeles.length === 0) throw new Rechazo("sin_archivos");
  rechazarAntecedentes([...contratos, ...anexos, ...papeles.map(({ archivo }) => archivo)]);

  const subidos = await recibirTodos([
    ...contratos.map((archivo) => ({ archivo, destino: { tipo: "contrato_trabajo" as const, nombre: "Contrato de trabajo" } })),
    ...anexos.map((archivo) => ({ archivo, destino: { tipo: "anexo" as const, nombre: "Anexo de contrato de trabajo" } })),
    ...papeles.map(({ archivo, papel }) => ({
      archivo,
      destino: { tipo: "papel_legajo" as const, nombre: papel.nombre, papel: codigoDePapel(papel.nombre) },
    })),
  ]);

  await db.$transaction(async (tx) => {
    let destino = existente?.id;
    if (!destino) {
      const trabajadorId = randomUUID();
      const trabajador = await tx.trabajador.upsert({
        where: { contratistaId_rut: { contratistaId: marco.contratistaId, rut: rut! } },
        update: {},
        create: { id: trabajadorId, contratistaId: marco.contratistaId, nombre, rut, enlace: codigoDeEnlace(trabajadorId) },
      });
      const llave = { trabajadorId: trabajador.id, contratoMarcoId: marco.id };
      destino = (await tx.asignacion.upsert({ where: { trabajadorId_contratoMarcoId: llave }, update: {}, create: llave })).id;
    }
    // Cargarle el contrato a quien venía por solicitud es aceptarlo: si la solicitud quedara
    // abierta, él no podría seguir con su contratación y la constructora no vería su legajo.
    await tx.solicitud.updateMany({
      where: { asignacionId: destino, estado: { not: "aceptada" } },
      data: { estado: "aceptada", decididaPorId: quien.usuarioId, decididaEn: new Date(), motivoRechazo: null },
    });
    // Con documentos nuevos, un ingreso rechazado vuelve a quedar por decidir.
    await tx.asignacion.updateMany({
      where: { id: destino, ingreso: "rechazado" },
      data: { ingreso: "pendiente", ingresoDecididoEn: null },
    });
    const documentos = subidos.map(({ id }) => ({ documentoId: id, asignacionId: destino }));
    await tx.documento.createMany({
      data: subidos.map((subido) => ({ ...subido, obraId: marco.obraId, asignacionId: destino, subidoPorId: quien.usuarioId })),
    });
    await encolar(
      tx,
      {
        tipo: "documentos_recibidos",
        obraId: marco.obraId,
        porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
        contratoMarcoId: marco.id,
        documentos,
      },
      envio,
    );
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "subir_documentos",
        contratoMarcoId: marco.id,
        asignacionId: destino,
        entrada: { documentos: subidos.map(({ id, tipo, nombre }) => ({ documentoId: id, tipo, nombre })) },
      },
    });
  }).catch(async (error: unknown) => {
    // Si la base no los guardó, los archivos no se quedan sueltos en el almacén.
    await descartar(subidos);
    throw error;
  });
}

const MOTIVO_MINIMO = 10;

/**
 * El contratista responde la solicitud que mandó un invitado. Aceptarla no lo deja entrar a la
 * obra: solo abre el paso siguiente, que es contratarlo y cargar su contrato para que el agente
 * lo revise. Rechazarla lleva un motivo, que el trabajador lee en su carpeta.
 */
export async function responderSolicitud(asignacionId: string, decision: "aceptada" | "rechazada", datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  try {
    if (!puede(quien, "cargar_trabajador")) throw new Rechazo("no_existe");
    // La decisión viaja desde el navegador: solo valen estas dos.
    if (decision !== "aceptada" && decision !== "rechazada") throw new Rechazo("no_existe");
    const asignacion = await db.asignacion.findFirst({
      where: { AND: [{ id: asignacionId }, alcance(quien).asignaciones] },
      include: { solicitud: true, contratoMarco: true },
    });
    if (!asignacion?.solicitud) throw new Rechazo("no_existe");
    const valor = datos.get("motivo");
    const motivo = typeof valor === "string" ? valor.trim().slice(0, 500) : "";
    if (decision === "rechazada" && motivo.length < MOTIVO_MINIMO) throw new Rechazo("falta_motivo");

    const { solicitud, contratoMarco } = asignacion;
    await db.$transaction(async (tx) => {
      const { count } = await tx.solicitud.updateMany({
        where: { id: solicitud.id, estado: "enviada" },
        data: {
          estado: decision,
          decididaPorId: quien.usuarioId,
          decididaEn: new Date(),
          motivoRechazo: decision === "rechazada" ? motivo : null,
        },
      });
      if (count === 0) throw new Rechazo("ya_respondida");
      await tx.aviso.create({
        data: {
          tipo: "aviso",
          obraId: contratoMarco.obraId,
          contratoMarcoId: contratoMarco.id,
          asignacionId: asignacion.id,
          paraTrabajadorId: asignacion.trabajadorId,
          asunto: decision === "aceptada" ? "Aceptaron tu solicitud" : "Tu solicitud no siguió",
          texto:
            decision === "aceptada"
              ? "Tu empleador aceptó tu solicitud. Ahora completa en tu carpeta los datos para tu contrato."
              : `Tu empleador no siguió con tu solicitud. Motivo: ${motivo}`,
          clave: `solicitud:${solicitud.id}`,
        },
      });
      await tx.bitacora.create({
        data: {
          obraId: contratoMarco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: decision === "aceptada" ? "aceptar_solicitud" : "rechazar_solicitud",
          contratoMarcoId: contratoMarco.id,
          asignacionId: asignacion.id,
        },
      });
    });
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`/contratista/cargar?falla=${error.falla}`);
  }
  redirect("/contratista/cargar");
}

/**
 * El contratista invita a un trabajador nuevo por enlace: solo su nombre y, si lo tiene, su
 * teléfono. El trabajador completa lo demás desde su teléfono, sin crear una cuenta.
 */
export async function invitarTrabajador(datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  let invitado: string;
  try {
    if (!puede(quien, "cargar_trabajador")) throw new Rechazo("no_existe");
    const ver = alcance(quien);
    const marco = await db.contratoMarco.findFirst({ where: { AND: [{ id: texto("contratoMarcoId") }, ver.contratosMarco] } });
    if (!marco) throw new Rechazo("no_existe");
    const nombre = texto("nombre").slice(0, 120);
    if (nombre.split(/\s+/).length < 2) throw new Rechazo("falta_nombre");
    const repetido = await db.trabajador.findFirst({
      where: { contratistaId: marco.contratistaId, rut: null, nombre: { equals: nombre, mode: "insensitive" } },
    });
    if (repetido) throw new Rechazo("ya_invitado");

    const trabajadorId = randomUUID();
    const asignacion = await db.$transaction(async (tx) => {
      await tx.trabajador.create({
        data: {
          id: trabajadorId,
          contratistaId: marco.contratistaId,
          nombre,
          telefono: texto("telefono").slice(0, 30) || null,
          enlace: codigoDeEnlace(trabajadorId),
        },
      });
      const creada = await tx.asignacion.create({
        data: { trabajadorId, contratoMarcoId: marco.id, solicitud: { create: {} } },
      });
      await tx.bitacora.create({
        data: {
          obraId: marco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "invitar_trabajador",
          contratoMarcoId: marco.id,
          asignacionId: creada.id,
        },
      });
      return creada;
    });
    invitado = asignacion.id;
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`/contratista/cargar?falla=${error.falla}`);
  }
  redirect(`/contratista/cargar?invitado=${invitado}`);
}
