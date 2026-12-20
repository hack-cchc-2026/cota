"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { calendarioOSupuesto, terminoDelContrato } from "@/agente/calendario";
import { ausenciasDe, diasQueVino, ES_AUSENCIA, type Ausencia } from "@/lib/ausencias";
import { enviarBorradorAFirma } from "@/lib/borradores";
import { db } from "@/lib/db";
import { archivosDe, descartar, recibirTodos, Rechazo } from "@/lib/documentos";
import { encolar } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import {
  AusenciaGuardada,
  DatosDeAusencia,
  diaDeRegreso,
  diasDeTrabajo,
  esFecha,
  fechaEnChile,
  hastaCuandoFalta,
  hastaSuContrato,
  maquetaDeAusencia,
  NOMBRE_DEL_COMPROBANTE,
  PAPEL_DE_AUSENCIA,
  revisarAusencia,
} from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import type { Prisma } from "@/prisma/generated/client";

const VUELTA = "/contratista/ausencias";

/**
 * El contratista cuenta lo que conversó con su trabajador. El agente lo revisa contra el calendario
 * de la obra, la asistencia y las otras ausencias: si falta algo se lo dice ahí mismo; si no, redacta el
 * comprobante y lo deja para que el contratista lo lea antes de enviarlo.
 */
export async function pedirComprobante(asignacionId: string, pedido: DatosDeAusencia): Promise<{ falta: string[] }> {
  const { quien } = await exigirUsuario("contratista");
  const leido = DatosDeAusencia.safeParse(pedido);
  const asignacion =
    leido.success && puede(quien, "registrar_ausencia")
      ? await db.asignacion.findFirst({
          where: { AND: [{ id: asignacionId }, alcance(quien).asignaciones] },
          include: { trabajador: true, contratoMarco: { include: { obra: true, contratista: true } } },
        })
      : null;
  if (!leido.success || !asignacion) return { falta: ["Elige a la persona y qué quieres registrar."] };

  // Lo que no corresponde a esa clase no se guarda, aunque haya quedado escrito en la pantalla.
  const conMotivo = leido.data.clase === "permiso" || leido.data.clase === "falta";
  const datos: DatosDeAusencia = {
    ...leido.data,
    ...(conMotivo ? {} : { motivo: "", detalle: "", conGoce: null }),
    folio: leido.data.clase === "licencia" ? leido.data.folio.trim().slice(0, 40) : "",
    detalle: conMotivo ? leido.data.detalle.trim().slice(0, 400) : "",
  };
  const { trabajador, contratoMarco: marco } = asignacion;
  const calendario = await calendarioOSupuesto(marco.id);
  const fechas = esFecha(datos.desde) && esFecha(datos.hasta);
  const contratoHasta = await terminoDelContrato(asignacion.id);
  const otras = await ausenciasDe({ asignacionId: asignacion.id });
  const { falta, ojo } = revisarAusencia(datos, {
    hoy: fechaEnChile(),
    nombre: trabajador.nombre,
    calendario,
    marcados: fechas ? await diasQueVino(asignacion.id, datos.desde, datos.hasta) : [],
    otras,
    contratoHasta,
  });
  if (falta.length > 0) return { falta };
  // El regreso cuenta lo que sigue pegado a esta ausencia y hasta dónde llega su contrato.
  const suCalendario = hastaSuContrato(calendario, contratoHasta);
  const regreso = diaDeRegreso(hastaCuandoFalta(datos, otras.filter((o) => o.estado === "lista"), suCalendario), suCalendario);

  const guardada: AusenciaGuardada = { ...datos, dias: diasDeTrabajo(datos.desde, datos.hasta, calendario).length, ojo };
  const id = randomUUID();
  await db.$transaction([
    db.documento.create({
      data: {
        id,
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        tipo: "otro",
        papel: PAPEL_DE_AUSENCIA,
        origen: "redactado",
        nombre: NOMBRE_DEL_COMPROBANTE(datos),
        fecha: new Date(`${datos.desde}T00:00:00Z`),
        clasificacion: guardada,
        texto: maquetaDeAusencia(
          datos,
          { empresa: marco.contratista, trabajador: { nombre: trabajador.nombre, rut: trabajador.rut }, obra: marco.obra.nombre },
          calendario,
          regreso,
        ),
        subidoPorId: quien.usuarioId,
      },
    }),
    db.bitacora.create({ data: { ...referencia({ obraId: marco.obraId, contratoMarcoId: marco.id, asignacionId: asignacion.id }), usuarioId: quien.usuarioId, accion: "registrar_ausencia", entrada: { documentoId: id } } }),
  ]);
  redirect(`${VUELTA}?listo=redactado#${id}`);
}

const referencia = (a: { obraId: string; contratoMarcoId: string; asignacionId: string }) => ({
  obraId: a.obraId,
  contratoMarcoId: a.contratoMarcoId,
  asignacionId: a.asignacionId,
  actor: "persona" as const,
});

/** La ausencia, si es de su gente y está en un estado en que se puede hacer eso. */
async function suAusencia(documentoId: string, estados: Ausencia["estado"][]) {
  const { quien } = await exigirUsuario("contratista");
  if (!puede(quien, "registrar_ausencia")) redirect(`${VUELTA}?falla=no_existe`);
  const [ausencia] = await ausenciasDe({ AND: [{ id: documentoId }, alcance(quien).documentos] });
  if (!ausencia || !estados.includes(ausencia.estado)) redirect(`${VUELTA}?falla=cambio`);
  return { quien, ausencia };
}

/** Deja los días justificados sin la firma en línea y despierta al agente para que avise las fechas. */
async function registrar(
  tx: Prisma.TransactionClient,
  a: Ausencia,
  usuarioId: string,
  cambios: { enPapel?: boolean; ruta?: string; mime?: string } = {},
) {
  const { ruta, mime, ...marca } = cambios;
  const guardada = AusenciaGuardada.parse({ ...a, ...marca, registradaEn: new Date().toISOString() });
  // En papel ya no espera la firma en línea; la licencia nunca la esperó.
  await tx.documento.update({ where: { id: a.documentoId }, data: { clasificacion: guardada, enviadoAFirmaEn: null, ruta, mime } });
  const { contratistaId } = await tx.contratoMarco.findUniqueOrThrow({ where: { id: a.contratoMarcoId }, select: { contratistaId: true } });
  await tx.bitacora.create({ data: { ...referencia(a), usuarioId, accion: "registrar_ausencia", entrada: { documentoId: a.documentoId, lista: true } } });
  await encolar(
    tx,
    {
      tipo: "plazo_vencido",
      plazo: "ausencia_acordada",
      obraId: a.obraId,
      porCuentaDe: { rol: "contratista", empresaId: contratistaId },
      contratoMarcoId: a.contratoMarcoId,
      asignacionId: a.asignacionId,
      documentoId: a.documentoId,
      fecha: fechaEnChile(),
    },
    `ausencia_acordada:${a.documentoId}`,
  );
}

/** El contratista leyó el comprobante y lo envía: con eso queda su firma y le llega al trabajador. */
export async function enviarComprobante(documentoId: string) {
  const { quien, ausencia } = await suAusencia(documentoId, ["por_enviar"]);
  if (ausencia.clase === "licencia") {
    await db.$transaction((tx) => registrar(tx, ausencia, quien.usuarioId));
    redirect(`${VUELTA}?listo=registrada`);
  }
  const asignacion = await db.asignacion.findUniqueOrThrow({
    where: { id: ausencia.asignacionId },
    include: { contratoMarco: { select: { obraId: true } } },
  });
  await db.$transaction((tx) =>
    enviarBorradorAFirma(tx, {
      documento: { id: documentoId, nombre: ausencia.documento, texto: ausencia.texto },
      asignacion,
      usuarioId: quien.usuarioId,
    }),
  );
  redirect(`${VUELTA}?listo=enviado`);
}

/** La foto o el PDF del comprobante firmado a mano, para quien no usa el teléfono. */
export async function subirFirmado(documentoId: string, datos: FormData) {
  const { quien, ausencia } = await suAusencia(documentoId, ["por_enviar", "por_firmar"]);
  let subidos: Awaited<ReturnType<typeof recibirTodos>> = [];
  try {
    const [archivo] = archivosDe(datos, "firmado");
    if (!archivo) throw new Rechazo("sin_archivos");
    subidos = await recibirTodos([{ archivo, destino: { tipo: "otro", nombre: ausencia.documento } }]);
    const { ruta, mime } = subidos[0]!;
    await db.$transaction((tx) => registrar(tx, ausencia, quien.usuarioId, { enPapel: true, ruta, mime }));
  } catch (error) {
    await descartar(subidos);
    if (!(error instanceof Rechazo)) throw error;
    redirect(`${VUELTA}?falla=${error.falla}`);
  }
  redirect(`${VUELTA}?listo=papel`);
}

/** Se retira mientras no esté firmada: para corregirla se hace otra. */
export async function retirarComprobante(documentoId: string) {
  const { quien, ausencia } = await suAusencia(documentoId, ["por_enviar", "por_firmar", "objetada"]);
  await db.$transaction([
    db.documento.updateMany({
      where: { AND: [ES_AUSENCIA, { id: documentoId, firmas: { none: { firmante: "trabajador" } } }] },
      data: { clasificacion: AusenciaGuardada.parse({ ...ausencia, anulada: true }), enviadoAFirmaEn: null },
    }),
    db.aviso.updateMany({ where: { clave: `a-firma:${documentoId}`, leidoEn: null }, data: { leidoEn: new Date() } }),
    db.bitacora.create({ data: { ...referencia(ausencia), usuarioId: quien.usuarioId, accion: "retirar_ausencia", entrada: { documentoId } } }),
  ]);
  redirect(`${VUELTA}?listo=retirado`);
}
