import { db } from "@/lib/db";
import {
  AusenciaGuardada,
  cubre,
  estadoDeAusencia,
  fechaEnChile,
  PAPEL_DE_AUSENCIA,
  type EstadoDeAusencia,
} from "@/lib/reglas";
import type { Prisma } from "@/prisma/generated/client";

// Los permisos, vacaciones, faltas y licencias, tal como quedaron guardados. El comprobante es un
// documento «otro» del trabajador que sigue como redactado aunque esté firmado: así no entra al legajo
// que revisa el agente ni a lo que ve la constructora, que lo lleva su propio empleador.

/** Solo los comprobantes de ausencias. */
export const ES_AUSENCIA = { tipo: "otro", papel: PAPEL_DE_AUSENCIA } satisfies Prisma.DocumentoWhereInput;

export type Ausencia = AusenciaGuardada & {
  documentoId: string;
  asignacionId: string;
  contratoMarcoId: string;
  obraId: string;
  nombre: string;
  /** El nombre del comprobante. */
  documento: string;
  texto: string;
  /** La foto o el PDF firmado en papel. */
  tieneArchivo: boolean;
  estado: EstadoDeAusencia;
  /** Desde cuándo está en ese estado. */
  desdeCuando: Date;
  /** Lo que dijo el trabajador si no está de acuerdo. */
  objecion: string | null;
};

/** Las ausencias que siguen en pie, de la más nueva a la más antigua. */
export async function ausenciasDe(donde: Prisma.DocumentoWhereInput): Promise<Ausencia[]> {
  const documentos = await db.documento.findMany({
    where: { AND: [ES_AUSENCIA, donde] },
    orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
    include: { firmas: true, asignacion: { include: { trabajador: { select: { nombre: true } } } } },
  });
  if (documentos.length === 0) return [];
  // Lo que el trabajador no aceptó queda en el aviso que le mandó a su empleador.
  const objeciones = await db.aviso.findMany({
    where: { clave: { in: documentos.map((d) => `objetado:${d.id}`) } },
    select: { clave: true, texto: true, creadoEn: true },
  });
  return documentos.flatMap((d) => {
    const datos = AusenciaGuardada.safeParse(d.clasificacion).data;
    if (!datos || datos.anulada || !d.asignacion || !d.asignacionId || !d.obraId) return [];
    const objetada = objeciones.find((o) => o.clave === `objetado:${d.id}`) ?? null;
    const firma = d.firmas.find((f) => f.firmante === "trabajador");
    const estado = estadoDeAusencia({
      enviada: d.enviadoAFirmaEn !== null,
      firmoElTrabajador: firma !== undefined,
      registrada: datos.registradaEn !== undefined,
      objetada: objetada !== null,
    });
    const desdeCuando = {
      por_enviar: d.creadoEn,
      por_firmar: d.enviadoAFirmaEn ?? d.creadoEn,
      objetada: objetada?.creadoEn ?? d.creadoEn,
      lista: firma?.firmadaEn ?? new Date(datos.registradaEn ?? d.creadoEn),
    }[estado];
    return [
      {
        ...datos,
        documentoId: d.id,
        asignacionId: d.asignacionId,
        contratoMarcoId: d.asignacion.contratoMarcoId,
        obraId: d.obraId,
        nombre: d.asignacion.trabajador.nombre,
        documento: d.nombre,
        texto: d.texto ?? "",
        tieneArchivo: d.ruta !== null,
        estado,
        desdeCuando,
        objecion: objetada?.texto.match(/«([^»]*)»\s*$/)?.[1] ?? null,
      },
    ];
  });
}

/** Las que ya dejan justificados sus días. */
export const justificadas = async (donde: Prisma.DocumentoWhereInput) =>
  (await ausenciasDe(donde)).filter((a) => a.estado === "lista");

/** De estos días, los que la persona tiene justificados. */
export const diasJustificados = (ausencias: Ausencia[], asignacionId: string, dias: string[]) =>
  dias.filter((dia) => ausencias.some((a) => a.asignacionId === asignacionId && cubre(a, dia)));

/** Los días en que la persona vino: marcó, o su empleador la puso en la ficha. */
export async function diasQueVino(asignacionId: string, desde: string, hasta: string): Promise<string[]> {
  const dia = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
  const registros = await db.registroDia.findMany({
    where: { asignacionId, fecha: { gte: dia(desde), lte: dia(hasta) }, OR: [{ enAsistencia: true }, { enFicha: true }] },
    select: { fecha: true },
    orderBy: { fecha: "asc" },
  });
  return registros.map((r) => r.fecha.toISOString().slice(0, 10));
}

/** Si ya terminó. */
export const yaPaso = (a: { hasta: string }, hoy = fechaEnChile()) => a.hasta < hoy;
