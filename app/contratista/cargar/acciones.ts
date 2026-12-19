"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { archivosDe, codigoDePapel, Rechazo, recibir } from "@/lib/documentos";
import { encolar } from "@/lib/eventos";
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

  const subidos = await Promise.all([
    ...contratos.map((archivo) => recibir(archivo, { tipo: "contrato_trabajo", nombre: "Contrato de trabajo" })),
    ...anexos.map((archivo) => recibir(archivo, { tipo: "anexo", nombre: "Anexo de contrato de trabajo" })),
    ...papeles.map(({ archivo, papel }) =>
      recibir(archivo, { tipo: "papel_legajo", nombre: papel.nombre, papel: codigoDePapel(papel.nombre) }),
    ),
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
    // Con documentos nuevos, un ingreso rechazado vuelve a quedar por decidir.
    await tx.asignacion.updateMany({
      where: { id: destino, ingreso: "rechazado" },
      data: { ingreso: "pendiente", ingresoDecididoEn: null },
    });
    const documentos = subidos.map(({ id }) => ({ documentoId: id, asignacionId: destino }));
    await tx.documento.createMany({
      data: subidos.map((subido) => ({ ...subido, obraId: marco.obraId, asignacionId: destino, subidoPorId: quien.usuarioId })),
    });
    await encolar(tx, {
      tipo: "documentos_recibidos",
      obraId: marco.obraId,
      porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
      contratoMarcoId: marco.id,
      documentos,
    });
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
  });
}
