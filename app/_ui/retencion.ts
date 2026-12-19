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
