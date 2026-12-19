import type { Expediente, EstadoDePapel } from "./index";

const ESTADO: Record<EstadoDePapel, string> = {
  al_dia: "Al día",
  falta: "Falta",
  sin_firma: "Sin firma",
  con_observacion: "Con observación",
  en_revision: "En revisión",
};
const VEREDICTO = { apto: "Apto", observado: "Observado", no_apto: "No apto" } as const;
const INGRESO = { pendiente: "Por decidir", aprobado: "Aprobado", rechazado: "Rechazado" } as const;

// Punto y coma: así lo abre una planilla configurada en español. Una celda que empieza con un
// signo de fórmula se antepone con una comilla, para que la planilla no la ejecute.
const celda = (valor: string | number | null) => {
  const texto = String(valor ?? "");
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[";\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
};

/**
 * El expediente de una obra como planilla: una fila por trabajador con el estado de cada
 * documento. Trae solo lo que la constructora ya ve en pantalla.
 */
export function informeEnCsv({ obra, columnas, grupos }: Expediente, fecha: string): string {
  const lineas: (string | number | null)[][] = [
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
  ];
  return lineas.map((linea) => linea.map(celda).join(";")).join("\r\n") + "\r\n";
}
