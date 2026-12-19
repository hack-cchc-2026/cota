import { db } from "@/lib/db";
import { porqueDicho } from "./frases";

// La suspensión del ingreso la propone el agente y la aprueba una persona. Sigue el patrón de la
// retención: rige mientras la propuesta esté aprobada y sin levantar (liberadaEn vacío).

export type Suspension = { porque: string | null };

/** Las suspensiones que rigen hoy, por asignación. */
export async function suspensionesVigentes(asignacionIds: string[]): Promise<Map<string, Suspension>> {
  if (asignacionIds.length === 0) return new Map();
  // Si la base todavía no conoce el tipo, la portería sigue decidiendo como antes.
  const filas = await db.propuesta
    .findMany({
      where: {
        tipo: "suspension",
        estado: "aprobada",
        liberadaEn: null,
        asignacionId: { in: asignacionIds },
      },
      select: { asignacionId: true, fundamento: true },
      orderBy: { decididaEn: "desc" },
    })
    .catch((error: unknown) => {
      console.error("No se pudieron leer las suspensiones:", error instanceof Error ? error.message : error);
      return [];
    });
  const vigentes = new Map<string, Suspension>();
  for (const f of filas) {
    if (f.asignacionId && !vigentes.has(f.asignacionId)) vigentes.set(f.asignacionId, { porque: porqueDicho(f.fundamento) });
  }
  return vigentes;
}
