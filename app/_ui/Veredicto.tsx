import type { EstadoVeredicto } from "@/prisma/generated/enums";
import { NOMBRE_DE_VEREDICTO } from "./formato";

const COLOR: Record<EstadoVeredicto, string> = {
  apto: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  observado: "bg-amber-50 text-amber-800 ring-amber-200",
  no_apto: "bg-red-50 text-red-800 ring-red-200",
};

export function Veredicto({ estado, enRevision = false }: { estado: EstadoVeredicto | null; enRevision?: boolean }) {
  const [color, texto] = enRevision
    ? ["bg-sky-50 text-sky-800 ring-sky-200", "En revisión"]
    : estado
      ? [COLOR[estado], NOMBRE_DE_VEREDICTO[estado]]
      : ["bg-stone-100 text-stone-600 ring-stone-200", "Sin revisar"];
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ${color}`}>
      {texto}
    </span>
  );
}
