import { ChevronDown } from "lucide-react";
import { diaCorto } from "@/app/_ui/formato";
import { FilaDeCaso } from "@/app/_ui/Caso";
import { lugarDe } from "./tarjeta";
import type { CasoVisto } from "@/lib/casos";

/**
 * Los casos que el agente llevó hasta el final no desaparecen: quedan al pie de la lista, plegados.
 * Al abrir uno se ve cómo se resolvió, por qué etapas pasó y con qué respaldo.
 */
export function CerradosPorElAgente({ cerrados, elegido, ver }: { cerrados: CasoVisto[]; elegido?: string; ver: (caso: string) => string }) {
  if (cerrados.length === 0) return null;
  return (
    <details open={cerrados.some(({ id }) => id === elegido)} className="group/cerrados">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 bg-hundido px-4 text-15 font-medium [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">Cerrados por el agente</span>
        <span className="tabular-nums">{cerrados.length}</span>
        <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/cerrados:rotate-180" />
      </summary>
      <ul>
        {cerrados.map((caso) => (
          <FilaDeCaso
            key={caso.id}
            caso={{ titulo: caso.titulo, lugar: lugarDe(caso), tono: "bien", sello: caso.cerradoEn ? `Cerrado el ${diaCorto(caso.cerradoEn)}` : "Cerrado" }}
            href={ver(caso.id)}
            elegido={caso.id === elegido}
          />
        ))}
      </ul>
    </details>
  );
}
