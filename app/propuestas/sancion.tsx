import { pesos } from "@/lib/reglas";
import type { TipoPropuesta } from "@/prisma/generated/enums";

export const SANCIONES = ["amonestacion", "multa", "retencion"] as const satisfies TipoPropuesta[];
export type Sancion = (typeof SANCIONES)[number];

export const TIPO: Record<Sancion, { nombre: string; varias: string; la: string }> = {
  amonestacion: { nombre: "Amonestación", varias: "Amonestaciones", la: "la amonestación" },
  multa: { nombre: "Multa", varias: "Multas", la: "la multa" },
  retencion: { nombre: "Retención del estado de pago", varias: "Retenciones", la: "la retención" },
};

/** El agente escribe el fundamento y, cuando hay monto, un bloque «Cálculo:» aparte. */
export function Fundamento({ texto, aprobado, sinCalculo = false }: { texto: string; aprobado?: number | null; sinCalculo?: boolean }) {
  const [razon, calculo] = texto.split(/\n+Cálculo:\s*\n?/);
  return (
    <>
      <p className="max-w-[72ch] whitespace-pre-line">{razon?.trim()}</p>
      {calculo && !sinCalculo && (
        <div className="mt-3 max-w-[72ch] rounded-fila bg-hundido px-4 py-3 text-15">
          <p className="font-medium">Cómo se calculó</p>
          <p className="mt-1 whitespace-pre-line text-texto-suave">{calculo.trim()}</p>
          {aprobado != null && !calculo.includes(`Total: ${pesos(aprobado)}.`) && (
            <p className="mt-1 font-medium">Se aprobó {pesos(aprobado)}, menos que ese total.</p>
          )}
        </div>
      )}
    </>
  );
}
