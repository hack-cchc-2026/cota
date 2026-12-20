import type { db as Base } from "@/lib/db";
import { citaExiste } from "@/lib/reglas";
import { FichaContratoMarco } from "@/lib/tipos";

/**
 * El precio de Torre B, como lo dice la cláusula cuarta del contrato marco inventado. La cita va
 * sin las negritas del texto para que se lea limpia en pantalla.
 */
export const PRECIO_DEL_CONTRATO = {
  campo: "monto",
  valor: "186500000",
  texto: "(ciento ochenta y seis millones quinientos mil pesos) más IVA",
} as const;

/**
 * Una base cargada antes de que la carga trajera el precio no lo tiene, y sin él no se puede
 * estimar cuánto del estado de pago queda detenido. Se agrega a lo leído del contrato marco.
 */
export async function completarPrecio(db: typeof Base): Promise<boolean> {
  const documento = await db.documento.findUnique({ where: { id: "marco-pintura-contrato" } });
  const leido = FichaContratoMarco.safeParse(documento?.lectura);
  if (!documento?.texto || !leido.success) return false;
  if (leido.data.datos.some((d) => d.campo === PRECIO_DEL_CONTRATO.campo)) return false;
  if (!citaExiste(documento.texto, PRECIO_DEL_CONTRATO.texto)) return false;

  const pagina = leido.data.datos[0]?.pagina ?? 1;
  const reglas = { ...leido.data, datos: [...leido.data.datos, { ...PRECIO_DEL_CONTRATO, pagina }] };
  await db.$transaction([
    db.documento.update({ where: { id: documento.id }, data: { lectura: reglas } }),
    db.contratoMarco.updateMany({ where: { id: "marco-pintura", reglas: { not: undefined } }, data: { reglas } }),
  ]);
  return true;
}
