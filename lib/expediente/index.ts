import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { COLUMNAS, filaDe, resumir } from "./filas";

export * from "./filas";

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
  };
}
export type Expediente = NonNullable<Awaited<ReturnType<typeof expedienteDeObra>>>;
