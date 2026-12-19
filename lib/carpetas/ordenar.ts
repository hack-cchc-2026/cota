import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { formatearRut } from "@/lib/reglas";
import { codigoDeEnlace } from "@/lib/sesion/firma";
import type { Prisma } from "@/prisma/generated/client";
import { TipoDocumento } from "@/prisma/generated/enums";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

export const FALLAS_DE_CARPETA = {
  no_existe: "Eso no existe o no lo puedes ver.",
  sin_ordenar: "El agente todavía está ordenando esta carpeta.",
  falta_motivo: "Escribe por qué lo cambias, en una frase. Queda como criterio de la obra.",
  mismo_lugar: "Ese archivo ya está ahí.",
  sin_archivos_suyos: "No hay archivos de esa persona en la carpeta.",
} as const;
export type FallaDeCarpeta = keyof typeof FALLAS_DE_CARPETA;

export class RechazoDeCarpeta extends Error {
  constructor(public falla: FallaDeCarpeta) {
    super(falla);
  }
}

/** Lo que el agente deja en cada archivo de una carpeta. Se lee con tolerancia: es su salida. */
const Clasificacion = z.object({
  tipo: z.enum(TipoDocumento).catch("otro"),
  papel: z.string().nullable().catch(null),
  trabajadorNuevo: z.object({ nombre: z.string().min(1), rut: z.string() }).nullable().catch(null),
});

const MOTIVO_MINIMO = 10;
type Marco = { id: string; obraId: string; contratistaId: string };

/** Pide revisar de nuevo el legajo de una asignación, con todos los archivos subidos que tiene. */
async function pedirRevision(tx: Prisma.TransactionClient, marco: Marco, asignacionId: string) {
  const documentos = await tx.documento.findMany({ where: { asignacionId, origen: "subido" }, select: { id: true } });
  if (documentos.length === 0) return;
  await encolar(tx, {
    tipo: "documentos_recibidos",
    obraId: marco.obraId,
    porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
    contratoMarcoId: marco.id,
    documentos: documentos.map(({ id }) => ({ documentoId: id, asignacionId })),
  });
}

async function carpetaOrdenada(quien: Usuario, carpetaId: string) {
  if (!puede(quien, "ordenar_carpeta")) throw new RechazoDeCarpeta("no_existe");
  const carpeta = await db.carpeta.findFirst({
    where: { AND: [{ id: carpetaId }, alcance(quien).carpetas] },
    include: { contratoMarco: true },
  });
  if (!carpeta) throw new RechazoDeCarpeta("no_existe");
  if (carpeta.estado === "recibida") throw new RechazoDeCarpeta("sin_ordenar");
  return carpeta;
}

/** La persona da por buena la asignación que hizo el agente. */
export async function confirmarCarpeta(quien: Usuario, carpetaId: string) {
  const carpeta = await carpetaOrdenada(quien, carpetaId);
  await db.$transaction(async (tx) => {
    const { count } = await tx.carpeta.updateMany({
      where: { id: carpeta.id, estado: "ordenada" },
      data: { estado: "confirmada", confirmadaEn: new Date(), confirmadaPorId: quien.usuarioId },
    });
    if (count === 0) return;
    await tx.bitacora.create({
      data: {
        obraId: carpeta.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "confirmar_carpeta",
        contratoMarcoId: carpeta.contratoMarcoId,
        entrada: { carpetaId: carpeta.id },
      },
    });
  });
}

/**
 * La persona corrige de quién es un archivo de la carpeta (o dice que no es de nadie). El
 * motivo queda como criterio de la obra y se piden de nuevo las revisiones que cambian.
 */
export async function moverArchivo(quien: Usuario, documentoId: string, asignacionId: string | null, escrito: unknown) {
  if (!puede(quien, "ordenar_carpeta")) throw new RechazoDeCarpeta("no_existe");
  const ver = alcance(quien);
  const documento = await db.documento.findFirst({
    where: { AND: [{ id: documentoId, carpetaId: { not: null }, origen: "subido" }, ver.documentos] },
    include: { carpeta: { include: { contratoMarco: true } } },
  });
  const carpeta = documento?.carpeta;
  if (!documento || !carpeta) throw new RechazoDeCarpeta("no_existe");
  if (carpeta.estado === "recibida") throw new RechazoDeCarpeta("sin_ordenar");
  const destino = asignacionId
    ? await db.asignacion.findFirst({
        where: { AND: [{ id: asignacionId, contratoMarcoId: carpeta.contratoMarcoId }, ver.asignaciones] },
        include: { trabajador: { select: { nombre: true } } },
      })
    : null;
  if (asignacionId && !destino) throw new RechazoDeCarpeta("no_existe");
  if ((destino?.id ?? null) === documento.asignacionId) throw new RechazoDeCarpeta("mismo_lugar");
  const motivo = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
  if (motivo.length < MOTIVO_MINIMO) throw new RechazoDeCarpeta("falta_motivo");

  const anterior = documento.asignacionId;
  const propuesto = Clasificacion.safeParse(documento.clasificacion).data;
  await db.$transaction(async (tx) => {
    await tx.documento.update({
      where: { id: documento.id },
      data: {
        asignacionId: destino?.id ?? null,
        // Suelto vuelve a ser un archivo sin clasificar; asignado, conserva lo que leyó el agente.
        tipo: destino ? (documento.tipo === "otro" ? (propuesto?.tipo ?? "otro") : documento.tipo) : "otro",
        papel: destino ? (documento.papel ?? propuesto?.papel ?? null) : null,
      },
    });
    await tx.correccion.create({
      data: {
        obraId: carpeta.obraId,
        usuarioId: quien.usuarioId,
        asignacionId: destino?.id ?? anterior,
        regla: "carpeta",
        motivo: `«${documento.nombre}» ${destino ? `es de ${destino.trabajador.nombre}` : "no es de nadie de esta obra"}: ${motivo}`,
      },
    });
    for (const afectada of [anterior, destino?.id]) {
      if (afectada) await pedirRevision(tx, carpeta.contratoMarco, afectada);
    }
    await tx.bitacora.create({
      data: {
        obraId: carpeta.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "mover_archivo",
        contratoMarcoId: carpeta.contratoMarcoId,
        asignacionId: destino?.id ?? anterior,
        entrada: { carpetaId: carpeta.id, documentoId: documento.id, de: anterior, a: destino?.id ?? null, motivo },
      },
    });
  });
}

/**
 * El agente encontró en la carpeta papeles de alguien que no está en la lista. Él no crea
 * trabajadores: la persona lo acepta aquí, y recién entonces existe, recibe sus archivos y
 * se revisa su legajo.
 */
export async function aceptarTrabajadorNuevo(quien: Usuario, carpetaId: string, rutEscrito: unknown) {
  const carpeta = await carpetaOrdenada(quien, carpetaId);
  const rut = formatearRut(typeof rutEscrito === "string" ? rutEscrito : "");
  if (!rut) throw new RechazoDeCarpeta("sin_archivos_suyos");
  const sueltos = await db.documento.findMany({ where: { carpetaId: carpeta.id, asignacionId: null, origen: "subido" } });
  const suyos = sueltos.flatMap((documento) => {
    const leido = Clasificacion.safeParse(documento.clasificacion).data;
    return leido?.trabajadorNuevo && formatearRut(leido.trabajadorNuevo.rut) === rut ? [{ documento, leido }] : [];
  });
  const nombre = suyos[0]?.leido.trabajadorNuevo?.nombre.trim();
  if (!nombre) throw new RechazoDeCarpeta("sin_archivos_suyos");
  const marco = carpeta.contratoMarco;

  await db.$transaction(async (tx) => {
    const trabajadorId = randomUUID();
    const trabajador = await tx.trabajador.upsert({
      where: { contratistaId_rut: { contratistaId: marco.contratistaId, rut } },
      update: {},
      create: { id: trabajadorId, contratistaId: marco.contratistaId, nombre, rut, enlace: codigoDeEnlace(trabajadorId) },
    });
    const llave = { trabajadorId: trabajador.id, contratoMarcoId: marco.id };
    const asignacion = await tx.asignacion.upsert({ where: { trabajadorId_contratoMarcoId: llave }, update: {}, create: llave });
    for (const { documento, leido } of suyos) {
      await tx.documento.update({
        where: { id: documento.id },
        data: { asignacionId: asignacion.id, tipo: leido.tipo, papel: leido.papel },
      });
    }
    await pedirRevision(tx, marco, asignacion.id);
    await tx.bitacora.create({
      data: {
        obraId: carpeta.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "aceptar_trabajador_nuevo",
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        entrada: { carpetaId: carpeta.id, documentos: suyos.length },
      },
    });
  });
}
