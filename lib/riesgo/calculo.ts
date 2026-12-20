import { z } from "zod";

// El monto en riesgo es una ESTIMACIÓN: cuánto suman las cotizaciones de los días trabajados y
// no cotizados de la gente de un contratista. Los porcentajes viven en un archivo editable
// (contenido/obra/monto-en-riesgo.json) y están por confirmar con el abogado y con Previred.

const Porcentaje = z.object({ nombre: z.string(), porcentaje: z.number().min(0).max(100), porConfirmar: z.boolean() });
export const Porcentajes = z.object({
  nota: z.string(),
  diasDelMes: z.number().int().positive(),
  descuentosAlTrabajador: z.array(Porcentaje),
  cargoDelEmpleador: z.array(Porcentaje),
});
export type Porcentajes = z.infer<typeof Porcentajes>;

export type MesDeTrabajador = { sueldo: number | null; diasTrabajados: number; diasCotizados: number | null };

export type MontoEnRiesgo = {
  /** Pesos, sin decimales. */
  monto: number;
  /** Trabajadores con días trabajados sin cotizar que entraron en la cuenta. */
  trabajadores: number;
  dias: number;
  /** Trabajadores con días sin cotizar que no tienen sueldo registrado: no se pudieron estimar. */
  sinSueldo: number;
};

const suma = (lista: { porcentaje: number }[]) => lista.reduce((total, { porcentaje }) => total + porcentaje, 0);

/** Sin planilla de cotizaciones, ningún día del mes está cotizado. */
export const diasSinCotizar = ({ diasTrabajados, diasCotizados }: MesDeTrabajador) =>
  Math.max(0, diasTrabajados - (diasCotizados ?? 0));

export function estimarMontoEnRiesgo(meses: MesDeTrabajador[], porcentajes: Porcentajes): MontoEnRiesgo {
  const tasa = (suma(porcentajes.descuentosAlTrabajador) + suma(porcentajes.cargoDelEmpleador)) / 100;
  const conDeuda = meses.filter((mes) => diasSinCotizar(mes) > 0);
  const estimables = conDeuda.filter((mes) => mes.sueldo != null);
  return {
    monto: Math.round(estimables.reduce((total, mes) => total + (mes.sueldo! / porcentajes.diasDelMes) * diasSinCotizar(mes) * tasa, 0)),
    trabajadores: estimables.length,
    dias: estimables.reduce((total, mes) => total + diasSinCotizar(mes), 0),
    sinSueldo: conDeuda.length - estimables.length,
  };
}
