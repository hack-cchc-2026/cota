import { z } from "zod";
import { abrir } from "@/lib/almacen";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { PAPEL_DE_AUSENCIA } from "@/lib/reglas";
import { Evidencia } from "@/lib/tipos";
import type { Documento } from "@/prisma/generated/client";

// Lo común a la ficha de un trabajador y a la de un contrato marco: basta para mostrarla.
const Ficha = z.object({
  titulo: z.string(),
  datos: z.array(z.object({ campo: z.string(), valor: z.string(), pagina: z.number(), texto: z.string() })),
  firmas: z.array(z.object({ quien: z.string(), presente: z.boolean(), pagina: z.number() })),
});
export type Ficha = z.infer<typeof Ficha>;

export type Cita = { clave: string; documentoId: string; pagina: number; texto: string };

export const fichaDe = (documento: Documento): Ficha | null => Ficha.safeParse(documento.lectura).data ?? null;

/** Todo lo que se muestra en el legajo de un trabajador, ya filtrado por el alcance de quien mira. */
export async function cargarLegajo(ver: Alcance, id: string) {
  const asignacion = await db.asignacion.findFirst({
    where: { AND: [{ id }, ver.asignaciones] },
    include: {
      trabajador: true,
      contratoMarco: { include: { obra: true, contratista: true } },
      // Los permisos y faltas tienen su propia pantalla: aquí se verían como un borrador del legajo.
      documentos: { where: { AND: [ver.documentos, { OR: [{ papel: null }, { papel: { not: PAPEL_DE_AUSENCIA } }] }] }, orderBy: { creadoEn: "asc" } },
      hallazgos: { where: { AND: [ver.hallazgos, { estado: "abierto" }] }, orderBy: { creadoEn: "asc" } },
      correcciones: { where: ver.correcciones, orderBy: { creadaEn: "desc" }, include: { usuario: true } },
      propuestas: {
        where: { AND: [ver.propuestas, { tipo: "ingreso" }] },
        orderBy: { creadaEn: "desc" },
        take: 1,
        include: { decididaPor: true },
      },
    },
  });
  if (!asignacion) return null;

  // Un hallazgo puede citar el contrato marco: también se puede abrir desde aquí.
  const marco = await db.documento.findFirst({
    where: {
      AND: [ver.documentos, { contratoMarcoId: asignacion.contratoMarcoId, asignacionId: null, tipo: "contrato_marco" }],
    },
    orderBy: { creadoEn: "desc" },
  });
  const documentos = [...asignacion.documentos, ...(marco ? [marco] : [])];

  const hallazgos = asignacion.hallazgos.map((hallazgo) => ({
    ...hallazgo,
    evidencias: (z.array(Evidencia).safeParse(hallazgo.evidencias).data ?? []).map((evidencia, indice) =>
      evidencia.clase === "cita" ? { ...evidencia, clave: `h.${hallazgo.id}.${indice}` } : evidencia,
    ),
  }));
  const citas: Cita[] = [
    ...hallazgos.flatMap((hallazgo) => hallazgo.evidencias.filter((evidencia) => evidencia.clase === "cita")),
    ...documentos.flatMap((documento) =>
      (fichaDe(documento)?.datos ?? []).map((dato, indice) => ({
        clave: `d.${documento.id}.${indice}`,
        documentoId: documento.id,
        pagina: dato.pagina,
        texto: dato.texto,
      })),
    ),
  ];
  return { asignacion, documentos, hallazgos, citas };
}
export type Legajo = NonNullable<Awaited<ReturnType<typeof cargarLegajo>>>;

/** El texto de un documento, si es de los que se pueden mostrar como texto. */
export async function textoDe(documento: Documento): Promise<string | null> {
  if (documento.texto) return documento.texto;
  if (!documento.ruta || documento.mime !== "text/plain") return null;
  // Un archivo que falta en el almacén no debe botar toda la carpeta: se muestra como no disponible.
  try {
    return (await abrir(documento.ruta)).toString("utf8");
  } catch {
    return null;
  }
}
