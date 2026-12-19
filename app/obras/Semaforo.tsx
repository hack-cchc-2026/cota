import { cx } from "@/app/_ui/estilos";
import type { Color, ObraConSemaforo } from "@/lib/semaforo";

export const COLOR: Record<Color, { punto: string; nombre: string; suave: string }> = {
  rojo: { punto: "bg-mal", nombre: "Rojo", suave: "bg-mal-suave" },
  amarillo: { punto: "bg-ojo", nombre: "Amarillo", suave: "bg-ojo-suave" },
  verde: { punto: "bg-bien", nombre: "Verde", suave: "bg-bien-suave" },
};

export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Los números que respaldan el color, en una línea. */
export function respaldo({ medidas }: ObraConSemaforo["contratistas"][number]): string {
  const porciento = medidas.trabajadores > 0 ? ` (${Math.round((medidas.enRegla / medidas.trabajadores) * 100)} %)` : "";
  const partes = [`${medidas.enRegla} de ${medidas.trabajadores} en regla${porciento}`];
  if (medidas.vencidos) partes.push(cuantos(medidas.vencidos, "vencido", "vencidos"));
  if (medidas.porVencer) partes.push(`${medidas.porVencer} por vencer`);
  if (medidas.cierre.exigible) {
    partes.push(medidas.cierre.faltan.length ? `cierre: falta ${medidas.cierre.faltan.length === 2 ? "F30-1 y cotizaciones" : medidas.cierre.faltan[0]}` : "cierre completo");
  }
  if (medidas.casosEsperando + medidas.casosEscalados) {
    partes.push(cuantos(medidas.casosEsperando + medidas.casosEscalados, "caso esperando", "casos esperando"));
  }
  if (medidas.retenciones) partes.push(cuantos(medidas.retenciones, "retención", "retenciones"));
  return partes.join(" · ");
}

export function Luz({ color }: { color: Color }) {
  return (
    <span className={cx("inline-flex h-6 shrink-0 items-center gap-1.5 justify-self-start rounded-full px-2.5 text-13 font-medium", COLOR[color].suave)}>
      <span aria-hidden className={cx("size-2 rounded-full", COLOR[color].punto)} />
      {COLOR[color].nombre}
    </span>
  );
}

export type { ObraConSemaforo };
