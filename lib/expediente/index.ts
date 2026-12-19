import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { COLUMNAS, filaDe, resumir } from "./filas";

export * from "./filas";

export type EstadoDelMes = "al_dia" | "dias_sin_cotizar" | "sin_cotizaciones";

/** Un mes está al día cuando se cotizaron al menos los días que la persona trabajó. */
export function estadoDelMes({ diasTrabajados, diasCotizados }: { diasTrabajados: number; diasCotizados: number | null }): EstadoDelMes {
  if (diasCotizados == null) return "sin_cotizaciones";
  return diasCotizados < diasTrabajados ? "dias_sin_cotizar" : "al_dia";
}

/**
 * El expediente de una obra: cada contratista con sus trabajadores y, por trabajador, qué
 * documentos tiene al día y cuáles faltan. Sale filtrado por el alcance de quien mira.
 */
export async function expedienteDeObra(ver: Alcance, obraId: string) {
  const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, ver.obras] } });
  if (!obra) return null;
  const contratos = await db.contratoMarco.findMany({
    where: { AND: [{ obraId }, ver.contratosMarco] },
    orderBy: { creadoEn: "asc" },
    include: {
      contratista: true,
      asignaciones: {
        where: ver.asignaciones,
        orderBy: { creadaEn: "asc" },
        include: {
          trabajador: true,
          documentos: { where: ver.documentos, orderBy: { creadoEn: "asc" } },
          hallazgos: { where: { AND: [ver.hallazgos, { estado: "abierto" }] } },
        },
      },
    },
  });

  // Los meses ya cerrados: días trabajados contra días cotizados y pagados. Sin montos.
  const cierres = await db.cierreMes.findMany({
    where: { AND: [ver.cierresMes, { asignacion: { contratoMarco: { obraId } } }] },
    orderBy: [{ periodo: "desc" }, { asignacion: { trabajador: { nombre: "asc" } } }],
    include: {
      asignacion: {
        select: {
          id: true,
          trabajador: { select: { nombre: true, rut: true } },
          contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
        },
      },
    },
  });
  const meses = cierres.map((cierre) => ({
    periodo: cierre.periodo,
    asignacionId: cierre.asignacion.id,
    contratista: cierre.asignacion.contratoMarco.contratista.razonSocial,
    trabajador: cierre.asignacion.trabajador,
    diasTrabajados: cierre.diasTrabajados,
    diasCotizados: cierre.diasCotizados,
    diasPagados: cierre.diasPagados,
    estado: estadoDelMes(cierre),
  }));

  const grupos = contratos.map((contrato) => {
    const filas = contrato.asignaciones.map(filaDe);
    return {
      contratoMarcoId: contrato.id,
      contratista: contrato.contratista.razonSocial,
      faena: contrato.faena,
      filas,
      resumen: resumir(filas),
    };
  });
  return {
    obra: { id: obra.id, nombre: obra.nombre },
    columnas: COLUMNAS,
    grupos,
    resumen: resumir(grupos.flatMap(({ filas }) => filas)),
    meses,
  };
}
export type Expediente = NonNullable<Awaited<ReturnType<typeof expedienteDeObra>>>;
