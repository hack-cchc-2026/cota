import { cuantos } from "@/app/_ui/formato";
import type { ClaseDeVencimiento, Vencimiento } from "@/lib/vencimientos";

export const CLASE: Record<ClaseDeVencimiento, string> = {
  contrato_marco: "Contrato marco",
  contrato_trabajo: "Contrato de trabajo",
  examen_altura: "Examen de altura",
  permiso_trabajo: "Permiso de trabajo",
};

export const cuandoVence = ({ dias }: Vencimiento) =>
  dias < 0 ? `Venció hace ${cuantos(-dias, "día", "días")}` : dias === 0 ? "Vence hoy" : `Vence en ${cuantos(dias, "día", "días")}`;
