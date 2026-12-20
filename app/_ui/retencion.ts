/**
 * El fundamento de una retención trae el razonamiento del agente y, aparte, el cálculo línea
 * por línea. Se separan para mostrar cada uno en su lugar.
 */
export function partesDe(fundamento: string): { razon: string; calculo: string[] } {
  const [razon = "", calculo] = fundamento.split(/\n\s*Cálculo:\s*\n/);
  return {
    razon: razon.trim(),
    calculo: calculo
      ? calculo
          .split("\n")
          .map((linea) => linea.trim())
          .filter(Boolean)
      : [],
  };
}

export type FilaDelCalculo = {
  etiqueta: string;
  /** Lo que se suma o se multiplica: pesos, porcentaje o días. Vacío si la fila solo explica. */
  valor: string;
  detalle: string;
  /** Una parte de la fila de arriba, como cada cotización dentro del total de cotizaciones. */
  parte?: boolean;
  total?: boolean;
};

const sinPunto = (texto: string) => texto.trim().replace(/\.$/, "");
const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/**
 * El cálculo del monto, que llega como una línea por paso, en filas de tabla: cada persona con
 * sus días, la base diaria, cada cotización con su porcentaje y el total. Lo que no es una cuenta
 * (una advertencia, por ejemplo) queda como nota debajo. No cambia ningún número: solo lo ordena.
 */
export function filasDelCalculo(lineas: string[]): { filas: FilaDelCalculo[]; notas: string[] } {
  const filas: FilaDelCalculo[] = [];
  const notas: string[] = [];
  for (const linea of lineas) {
    const cotizaciones = linea.match(/^(Cotizaciones que faltan), ([\d.,]+ ?%) de esa base: (.+)$/);
    if (cotizaciones) {
      filas.push({ etiqueta: cotizaciones[1]!, valor: cotizaciones[2]!, detalle: "Sobre la base de cada día" });
      for (const parte of sinPunto(cotizaciones[3]!).split("; ")) {
        const [, nombre, porcentaje] = parte.match(/^(.*\S)\s+([\d.,]+ ?%)$/) ?? [];
        filas.push(nombre ? { etiqueta: nombre, valor: porcentaje!, detalle: "", parte: true } : { etiqueta: parte, valor: "", detalle: "", parte: true });
      }
      continue;
    }
    const total = linea.match(/^Total: (\$\d{1,3}(?:\.\d{3})*)\.?\s*(.*)$/);
    if (total) {
      filas.push({ etiqueta: "Total", valor: total[1]!, detalle: total[2]!, total: true });
      continue;
    }
    const dias = linea.match(/^(.+?): (\d+) (días? trabajados?) sin cotizar\.\s*(.*)$/);
    if (dias) {
      filas.push({ etiqueta: dias[1]!, valor: `${dias[2]} ${Number(dias[2]) === 1 ? "día" : "días"} sin cotizar`, detalle: dias[4]! });
      continue;
    }
    const monto = linea.match(/^(.+?): (\$\d{1,3}(?:\.\d{3})*)\.?\s*(.*)$/);
    if (monto) {
      filas.push({ etiqueta: monto[1]!, valor: monto[2]!, detalle: monto[3]! });
      continue;
    }
    const explica = linea.match(/^([^:]{3,60}): (.+)$/);
    if (explica) {
      filas.push({ etiqueta: explica[1]!, valor: "", detalle: conMayuscula(sinPunto(explica[2]!)) + "." });
      continue;
    }
    notas.push(linea);
  }
  return { filas, notas };
}

const POR_CONFIRMAR = /\s*Por confirmar con el abogado\.?/g;

/**
 * La razón del agente separada de su respaldo: lo que él escribió, y aparte la cláusula del
 * contrato marco, la ley y los dictámenes que agrega el código. «Por confirmar con el abogado»
 * se dice una vez para todo el respaldo, no en cada párrafo.
 */
export function respaldoDe(razon: string): { texto: string[]; respaldo: { texto: string; enlace: string | null }[]; porConfirmar: boolean } {
  const parrafos = razon.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const esRespaldo = (p: string) => /^(Lo permite |Respaldo: )/.test(p);
  return {
    texto: parrafos.filter((p) => !esRespaldo(p)),
    respaldo: parrafos.filter(esRespaldo).map((p) => {
      const limpio = p.replace(POR_CONFIRMAR, "").replace(/^Respaldo: /, "").trim();
      const [, sinEnlace, enlace] = limpio.match(/^(.*?)\s*(https?:\/\/\S+)$/s) ?? [];
      return { texto: sinEnlace ?? limpio, enlace: enlace ?? null };
    }),
    porConfirmar: POR_CONFIRMAR.test(razon),
  };
}
