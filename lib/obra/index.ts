import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";

export type Paso = {
  nombre: string;
  hecho: boolean;
  /** Qué falta, cuando falta. */
  detalle: string | null;
  href: string;
};

/**
 * Qué le falta a cada obra para que la plataforma funcione en ella: un contratista, su contrato
 * marco leído y confirmado por las dos partes, una fuente de asistencia y gente cargada.
 */
export async function puestaEnMarcha(ver: Alcance) {
  const obras = await db.obra.findMany({
    where: ver.obras,
    orderBy: { creadaEn: "asc" },
    include: {
      contratosMarco: {
        where: ver.contratosMarco,
        orderBy: { creadoEn: "asc" },
        include: {
          contratista: { select: { razonSocial: true } },
          documentos: { where: { AND: [ver.documentos, { tipo: "contrato_marco", asignacionId: null }] }, select: { leidoEn: true } },
          _count: { select: { asignaciones: true } },
        },
      },
      // Basta una marca de asistencia de cualquier origen: una hoja subida o el sistema de la obra.
      registrosDia: { where: { AND: [ver.registrosDia, { enAsistencia: true }] }, select: { id: true }, take: 1 },
    },
  });

  return obras.map((obra) => {
    const pasos: Paso[] = [
      {
        nombre: "Agregar un contratista",
        hecho: obra.contratosMarco.length > 0,
        detalle: "Todavía no hay ninguno en esta obra.",
        href: `/administrador/contratista?obra=${obra.id}`,
      },
      ...obra.contratosMarco.flatMap((marco): Paso[] => {
        const con = marco.contratista.razonSocial;
        const subido = marco.documentos.length > 0;
        const leido = marco.documentos.some((documento) => documento.leidoEn);
        const faltan = [
          marco.reglasConfirmadasPorMandanteEn ? null : "la constructora",
          marco.reglasConfirmadasPorContratistaEn ? null : "el contratista",
        ].filter(Boolean);
        return [
          {
            nombre: `Subir el contrato marco con ${con}`,
            hecho: subido,
            detalle: "De ahí saca el agente las reglas con que revisa a su gente.",
            href: `/administrador/contrato-marco/${marco.id}`,
          },
          {
            nombre: `Confirmar las reglas del contrato con ${con}`,
            hecho: leido && faltan.length === 0,
            detalle: !subido
              ? "Primero hay que subir el contrato."
              : !leido
                ? "El agente todavía lo está leyendo."
                : `Falta que confirme ${faltan.join(" y ")}.`,
            href: subido ? `/contrato-marco/${marco.id}` : `/administrador/contrato-marco/${marco.id}`,
          },
          {
            nombre: `Trabajadores de ${con} cargados`,
            hecho: marco._count.asignaciones > 0,
            detalle: "Los carga el contratista, con sus documentos o por enlace.",
            href: "/administrador",
          },
        ];
      }),
      {
        nombre: "Una fuente de asistencia",
        hecho: obra.asistenciaConectadaEn != null || obra.registrosDia.length > 0,
        detalle: "El administrativo de obra conecta el sistema de asistencia o sube la primera hoja del libro, desde Asistencia.",
        href: `/asistencia?obra=${obra.id}`,
      },
    ];
    return {
      obra: { id: obra.id, nombre: obra.nombre, direccion: obra.direccion },
      pasos,
      faltan: pasos.filter(({ hecho }) => !hecho).length,
    };
  });
}
export type PuestaEnMarcha = Awaited<ReturnType<typeof puestaEnMarcha>>[number];
