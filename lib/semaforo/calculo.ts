import { REGLAS, type ClaveDeMotivo, type Color, type Destino, type Medidas, type Regla } from "./reglas";

export type Motivo = { clave: ClaveDeMotivo; color: Exclude<Color, "verde">; frase: string; destino: Destino };

export type Luz = {
  color: Color;
  /** La frase que va junto al color: el motivo más grave, o por qué está en verde. */
  motivo: string;
  /** Todos los motivos, del más grave al más leve. */
  motivos: Motivo[];
};

const ORDEN: Record<Color, number> = { rojo: 2, amarillo: 1, verde: 0 };

/**
 * El color de un contratista en una obra. Lo decide el código con las reglas de `reglas.ts`. El
 * consejo de cada regla («No pagues el estado de pago») es solo para la constructora.
 */
export function luzDe(medidas: Medidas, lado: "mandante" | "contratista" = "mandante", reglas: Regla[] = REGLAS): Luz {
  const motivos = reglas
    .map((regla) => ({ regla, frase: regla.motivo(medidas) }))
    .filter((r): r is { regla: Regla; frase: string } => r.frase !== null)
    .map(({ regla, frase }) => ({
      clave: regla.clave,
      color: regla.color,
      frase: lado === "mandante" && regla.consejo ? `${frase} ${regla.consejo}` : frase,
      destino: regla.destino,
    }))
    .sort((a, b) => ORDEN[b.color] - ORDEN[a.color]);
  const primero = motivos[0];
  if (!primero) return { color: "verde", motivo: fraseVerde(medidas), motivos };
  return { color: primero.color, motivo: primero.frase, motivos };
}

function fraseVerde({ trabajadores, enRegla }: Medidas): string {
  if (trabajadores === 0) return "Todavía no tiene trabajadores en la obra.";
  return `${enRegla} de ${trabajadores} trabajadores en regla, sin papeles vencidos ni pagos pendientes.`;
}

/** El color de una obra es el peor de sus contratistas. */
export function peorColor(colores: Color[]): Color {
  return colores.reduce<Color>((peor, color) => (ORDEN[color] > ORDEN[peor] ? color : peor), "verde");
}

/** Cuántos contratistas hay de cada color, y la frase para la entrada: «1 contratista en rojo y 2 en amarillo». */
export function cuentaDelSemaforo(obras: { contratistas: { color: Color }[] }[]) {
  const colores = obras.flatMap((o) => o.contratistas.map((c) => c.color));
  const rojo = colores.filter((c) => c === "rojo").length;
  const amarillo = colores.filter((c) => c === "amarillo").length;
  const verde = colores.length - rojo - amarillo;
  const partes = [rojo && `${rojo} en rojo`, amarillo && `${amarillo} en amarillo`].filter(Boolean) as string[];
  const frase =
    colores.length === 0
      ? "Todavía no hay contratistas."
      : partes.length === 0
        ? "Todos en verde."
        : `${partes.join(" y ")}${verde ? `; ${verde} en verde` : ""}.`;
  return { rojo, amarillo, verde, frase: frase.charAt(0).toUpperCase() + frase.slice(1) };
}
