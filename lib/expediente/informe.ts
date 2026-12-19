import { enCsv, type LineaDeCsv } from "@/lib/csv";
import { nombreDelMes } from "@/lib/reglas";
import type { EstadoDelMes, EstadoDePapel, Expediente } from "./index";

const ESTADO: Record<EstadoDePapel, string> = {
  al_dia: "Al día",
  falta: "Falta",
  sin_firma: "Sin firma",
  con_observacion: "Con observación",
  en_revision: "En revisión",
};
const MES: Record<EstadoDelMes, string> = {
  al_dia: "Al día",
  dias_sin_cotizar: "Días sin cotizar",
  sin_cotizaciones: "No aparece en las cotizaciones",
};
const VEREDICTO = { apto: "Apto", observado: "Observado", no_apto: "No apto" } as const;
const INGRESO = { pendiente: "Por decidir", aprobado: "Aprobado", rechazado: "Rechazado" } as const;

/**
 * El expediente de una obra como planilla: una fila por trabajador con el estado de cada
 * documento y, debajo, los meses cerrados con los días trabajados y cotizados. Trae solo lo
 * que la constructora ya ve en pantalla.
 */
export function informeEnCsv({ obra, columnas, grupos, meses }: Expediente, fecha: string): string {
  const lineas: LineaDeCsv[] = [
    [`Informe de documentos laborales, ${obra.nombre}`],
    [`Al ${fecha}`],
    [],
    ["Contratista", "Faena", "Trabajador", "RUT", "Función", "Veredicto del agente", "Ingreso a la obra", ...columnas.map((c) => c.nombre), "Documentos pendientes"],
    ...grupos.flatMap(({ contratista, faena, filas }) =>
      filas.map((fila) => [
        contratista,
        faena,
        fila.trabajador.nombre,
        fila.trabajador.rut,
        fila.funcion,
        fila.enRevision ? "En revisión" : fila.veredicto ? VEREDICTO[fila.veredicto] : "Sin revisar",
        INGRESO[fila.ingreso],
        ...columnas.map(({ clave }) => ESTADO[fila.celdas[clave]?.estado ?? "falta"]),
        fila.pendientes,
      ]),
    ),
    ...(meses.length === 0
      ? []
      : [
          [],
          ["Días trabajados y cotizados por mes"],
          ["Mes", "Contratista", "Trabajador", "RUT", "Días trabajados", "Días cotizados", "Días pagados", "Estado"],
          ...meses.map((mes) => [
            nombreDelMes(mes.periodo),
            mes.contratista,
            mes.trabajador.nombre,
            mes.trabajador.rut,
            mes.diasTrabajados,
            mes.diasCotizados,
            mes.diasPagados,
            MES[mes.estado],
          ]),
        ]),
  ];
  return enCsv(lineas);
}
