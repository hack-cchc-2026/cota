import { z } from "zod";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { formatearRut } from "@/lib/reglas";
import type { FichaAsistencia } from "@/lib/tipos";
import { RechazoDelDia } from "./fallas";

const hora = z.string().regex(/^([01]?\d|2[0-3]):[0-5]\d$/).or(z.literal(""));

/** Lo que manda el sistema de asistencia de la obra: las marcas de un día. */
export const MarcasDelDia = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  marcas: z
    .array(
      z.object({
        rut: z.string().min(3).max(20),
        nombre: z.string().min(1).max(120),
        entrada: hora.default(""),
        salida: hora.default(""),
      }),
    )
    .min(1)
    .max(2000),
});
export type MarcasDelDia = z.infer<typeof MarcasDelDia>;

const dosCifras = (valor: string) => (valor ? valor.padStart(5, "0") : "");

/**
 * Recibe las marcas de un día que llegan solas, sin foto ni archivo: quedan como una hoja de
 * la obra ya leída (no hace falta el lector) y se deja el evento para que el agente las cruce.
 * Si el sistema manda el mismo día otra vez, la hoja se reemplaza por la más nueva.
 */
export async function recibirMarcas(
  obra: { id: string; mandanteId: string },
  { fecha, marcas }: MarcasDelDia,
  origen: { nombre: string; usuarioId?: string },
) {
  const filas = marcas.flatMap(({ rut, nombre, entrada, salida }) => {
    const limpio = formatearRut(rut);
    if (!limpio || !(entrada || salida)) return [];
    const [desde, hasta] = [dosCifras(entrada), dosCifras(salida)];
    return [{ nombre, rut: limpio, entrada: desde, salida: hasta, ilegibles: [], pagina: 1, texto: `${nombre} | ${limpio} | ${desde} | ${hasta}` }];
  });
  if (filas.length === 0) throw new RechazoDelDia("sin_marcas");

  const lectura: FichaAsistencia = { fecha, empresa: "", empresaRut: "", filas };
  const texto = [`${origen.nombre}, ${fecha}`, "Nombre | RUT | Entrada | Salida", ...filas.map((f) => f.texto)].join("\n");
  const id = `marcas-${obra.id}-${fecha}`;
  const dia = new Date(`${fecha}T00:00:00Z`);
  const datos = { nombre: origen.nombre, texto, lectura, leidoEn: new Date(), subidoPorId: origen.usuarioId ?? null };

  await db.$transaction(async (tx) => {
    await tx.documento.upsert({
      where: { id },
      update: datos,
      create: { ...datos, id, obraId: obra.id, tipo: "asistencia", fecha: dia },
    });
    await encolar(tx, {
      tipo: "asistencia_recibida",
      obraId: obra.id,
      porCuentaDe: { rol: "mandante", empresaId: obra.mandanteId },
      documentoId: id,
      fecha,
    });
    await tx.bitacora.create({
      data: {
        obraId: obra.id,
        actor: "persona",
        usuarioId: origen.usuarioId,
        accion: "recibir_marcas",
        entrada: { documentoId: id, fecha, marcas: filas.length, origen: origen.nombre },
      },
    });
  });
  return { documentoId: id, marcas: filas.length };
}
