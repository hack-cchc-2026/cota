import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "./estilos";
import { TARJETA } from "./Tarjeta";

/**
 * Un bloque que empieza cerrado: para lo que ya está bien o se consulta de vez en cuando. Cerrado
 * dice qué hay adentro y cuánto, así nada queda escondido sin avisar. Lo que espera a alguien no
 * va aquí: eso se ve siempre.
 */
export function Plegable({
  titulo,
  icono: Icono,
  cuenta,
  resumen,
  abierto = false,
  children,
  className,
}: {
  titulo: string;
  icono?: LucideIcon;
  cuenta?: number;
  /** Lo que dice el bloque en una frase, para no tener que abrirlo. */
  resumen?: ReactNode;
  abierto?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details open={abierto} className={cx(TARJETA, "group/plegable @container", className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-bloque px-5 py-3 hover:bg-hundido/60 group-open/plegable:hover:bg-transparent [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2.5 text-16 font-medium">
            {Icono && <Icono aria-hidden className="size-[18px] shrink-0 text-texto-tenue" strokeWidth={1.75} />}
            {titulo}
            {cuenta != null && <span className="text-13 font-normal text-texto-tenue tabular-nums">{cuenta}</span>}
          </h2>
          {resumen && <span className="mt-0.5 block text-15 text-texto-suave">{resumen}</span>}
        </span>
        <ChevronDown
          aria-hidden
          size={18}
          strokeWidth={1.75}
          className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/plegable:rotate-180"
        />
      </summary>
      <div className="px-5 pb-2">{children}</div>
    </details>
  );
}
