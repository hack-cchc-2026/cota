// Punto y coma: así lo abre una planilla configurada en español. Una celda que empieza con un
// signo de fórmula se antepone con una comilla, para que la planilla no la ejecute. Un número
// es un número: un negativo no se toca.
const celda = (valor: string | number | null) => {
  const texto = String(valor ?? "");
  const seguro = typeof valor !== "number" && /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[";\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
};

export type LineaDeCsv = (string | number | null)[];

/** Las líneas como texto de una planilla `.csv`. */
export const enCsv = (lineas: LineaDeCsv[]): string => lineas.map((linea) => linea.map(celda).join(";")).join("\r\n") + "\r\n";

/** La respuesta con que se descarga: la marca inicial hace que la planilla lea bien las tildes. */
export const descargaDeCsv = (texto: string, nombre: string) =>
  new Response(`﻿${texto}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nombre}"`,
      "cache-control": "private, no-store",
    },
  });
