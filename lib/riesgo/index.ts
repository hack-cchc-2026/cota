import { readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";
import { fechaEnChile, mesAnterior } from "@/lib/reglas";
import { estimarMontoEnRiesgo, Porcentajes, type MontoEnRiesgo } from "./calculo";

export * from "./calculo";

let leidos: Porcentajes | undefined;
export function porcentajesDeRiesgo(): Porcentajes {
  leidos ??= Porcentajes.parse(JSON.parse(readFileSync(path.join(process.cwd(), "contenido", "obra", "monto-en-riesgo.json"), "utf8")));
  return leidos;
}

/**
 * El monto en riesgo estimado de cada contratista que ve la constructora, por el mes que se
 * cierra ahora. Usa el sueldo de cada trabajador solo para sumar: lo que sale de aquí es el
 * total por contratista, nunca la cifra de una persona. Un contratista no lo ve.
 */
export async function montosEnRiesgo(quien: Extract<Quien, { tipo: "usuario" }>, hoy: string = fechaEnChile()) {
  const riesgos: Record<string, MontoEnRiesgo & { periodo: string }> = {};
  if (quien.rol !== "administrador_obra" && quien.rol !== "administrativo_obra") return riesgos;
  const ver = alcance(quien);
  const periodo = mesAnterior(hoy);
  const cierres = await db.cierreMes.findMany({
    where: { AND: [ver.cierresMes, { periodo }] },
    select: { diasTrabajados: true, diasCotizados: true, asignacion: { select: { sueldo: true, contratoMarcoId: true } } },
  });
  for (const contratoMarcoId of new Set(cierres.map((cierre) => cierre.asignacion.contratoMarcoId))) {
    const meses = cierres
      .filter((cierre) => cierre.asignacion.contratoMarcoId === contratoMarcoId)
      .map((c) => ({ sueldo: c.asignacion.sueldo, diasTrabajados: c.diasTrabajados, diasCotizados: c.diasCotizados }));
    riesgos[contratoMarcoId] = { ...estimarMontoEnRiesgo(meses, porcentajesDeRiesgo()), periodo };
  }
  return riesgos;
}
export type MontosEnRiesgo = Awaited<ReturnType<typeof montosEnRiesgo>>;

export const NOTA_DE_RIESGO = "Estimación de cotizaciones impagas, por confirmar con el abogado y Previred.";
