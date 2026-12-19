import type { db as Base } from "@/lib/db";
import { citaExiste } from "@/lib/reglas";
import { FichaContratoMarco } from "@/lib/tipos";

/** El horario de Torre B, tal como lo dice la cláusula octava del contrato marco inventado. */
export const HORARIO_DE_LA_OBRA = {
  campo: "horario_obra",
  valor: "lunes a jueves de 8:00 a 17:30 y viernes de 8:00 a 16:00",
  texto: "lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas",
} as const;

/**
 * Una base cargada antes de que la carga trajera el horario no lo tiene, y sin él no se sabe
 * qué días abre la obra. Se agrega a lo leído del contrato marco, sin tocar nada más.
 */
export async function completarHorario(db: typeof Base): Promise<boolean> {
  const documento = await db.documento.findUnique({ where: { id: "marco-pintura-contrato" } });
  const leido = FichaContratoMarco.safeParse(documento?.lectura);
  if (!documento?.texto || !leido.success) return false;
  if (leido.data.datos.some((d) => d.campo === HORARIO_DE_LA_OBRA.campo)) return false;
  if (!citaExiste(documento.texto, HORARIO_DE_LA_OBRA.texto)) return false;

  const pagina = leido.data.datos[0]?.pagina ?? 1;
  const reglas = { ...leido.data, datos: [...leido.data.datos, { ...HORARIO_DE_LA_OBRA, pagina }] };
  await db.$transaction([
    db.documento.update({ where: { id: documento.id }, data: { lectura: reglas } }),
    db.contratoMarco.updateMany({ where: { id: "marco-pintura", reglas: { not: undefined } }, data: { reglas } }),
  ]);
  return true;
}
