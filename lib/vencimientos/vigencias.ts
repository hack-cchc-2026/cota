import { z } from "zod";
import { esFecha } from "@/lib/reglas";

export type ClaseDeVencimiento = "contrato_marco" | "contrato_trabajo" | "examen_altura" | "permiso_trabajo";

/** Días con aviso: lo que vence dentro de este plazo se destaca. */
export const DIAS_DE_AVISO = 30;

const UN_DIA = 24 * 60 * 60 * 1000;
export const diasHasta = (fecha: string, hoy: string) =>
  Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / UN_DIA);

// De la ficha guardada solo interesa hasta cuándo vale el documento.
const Vigencia = z.object({
  datos: z.array(z.object({ campo: z.string(), valor: z.string() })).optional(),
  acredita: z.object({ tipo: z.enum(["examen_altura", "permiso_trabajo"]), hasta: z.string() }).optional(),
});

type Papel = { id: string; tipo: string; lectura: unknown };

/**
 * Hasta cuándo vale lo que hay en un legajo. Los documentos llegan del más nuevo al más antiguo:
 * de cada clase manda el último que trae fecha (un anexo que prorroga reemplaza al contrato).
 */
export function vigenciasDelLegajo(documentos: Papel[]): { clase: ClaseDeVencimiento; fecha: string; documentoId: string }[] {
  const porClase = new Map<ClaseDeVencimiento, { fecha: string; documentoId: string }>();
  for (const documento of documentos) {
    const ficha = Vigencia.safeParse(documento.lectura).data;
    if (!ficha) continue;
    const termino = ficha.datos?.find(({ campo }) => campo === "fecha_termino")?.valor;
    const hallados: [ClaseDeVencimiento, string | undefined][] = [
      [documento.tipo === "contrato_trabajo" || documento.tipo === "anexo" ? "contrato_trabajo" : "contrato_marco", termino],
      [ficha.acredita?.tipo ?? "examen_altura", ficha.acredita?.hasta],
    ];
    for (const [clase, fecha] of hallados) {
      if (clase === "contrato_marco" || !fecha || !esFecha(fecha) || porClase.has(clase)) continue;
      porClase.set(clase, { fecha, documentoId: documento.id });
    }
  }
  return [...porClase].map(([clase, resto]) => ({ clase, ...resto }));
}
