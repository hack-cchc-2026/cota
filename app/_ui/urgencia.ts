import { esFecha, fechaEnChile, fechaLarga } from "@/lib/reglas/fechas";

/**
 * Cuánto apura arreglar lo que detiene a un trabajador nuevo. Sale de una sola cuenta: los días
 * que faltan para que empiece según su contrato. Sin el arreglo no pasa la portería, así que si
 * entra en tres días o menos (un viernes para el lunes) es urgente. Criterio por confirmar con
 * obra: está anotado en docs/decisiones-demo.md.
 */
export const DIAS_PARA_URGENTE = 3;

export type Urgencia = { urgente: boolean; texto: string };

const UN_DIA = 86_400_000;
const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / UN_DIA);

export function urgenciaDe(inicio: string | null, hoy: string = fechaEnChile()): Urgencia {
  if (!inicio || !esFecha(inicio)) {
    return { urgente: false, texto: "Su contrato no dice cuándo empieza: arréglalo antes de que llegue a la obra." };
  }
  const faltan = diasEntre(hoy, inicio);
  if (faltan < 0) return { urgente: true, texto: "Urgente: su contrato ya empezó y sin esto no pasa la portería." };
  if (faltan === 0) return { urgente: true, texto: "Urgente: empieza hoy y sin esto no pasa la portería." };
  if (faltan <= DIAS_PARA_URGENTE) {
    return { urgente: true, texto: `Urgente: entra el ${fechaLarga(inicio)} y sin esto no pasa la portería.` };
  }
  return { urgente: false, texto: `Se puede arreglar en los próximos días: entra el ${fechaLarga(inicio)}.` };
}

/** Lo que el agente leyó en un documento: el valor de un campo, o null si no lo encontró. */
export function datoLeido(lectura: unknown, campo: string): string | null {
  if (!lectura || typeof lectura !== "object" || !("datos" in lectura) || !Array.isArray(lectura.datos)) return null;
  const dato = (lectura.datos as unknown[]).find(
    (d): d is { campo: string; valor: unknown } => typeof d === "object" && d !== null && "campo" in d && d.campo === campo,
  );
  return typeof dato?.valor === "string" && dato.valor.trim() ? dato.valor.trim() : null;
}
