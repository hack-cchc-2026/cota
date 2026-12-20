"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { cx, enlace } from "@/app/_ui/estilos";
import { fechaCorta } from "@/app/_ui/formato";
import type { FuenteRevisada } from "@/lib/fuentes/tipos";

export const LEIDO: Record<FuenteRevisada["leido"], string> = {
  texto_vigente: "Texto vigente en LeyChile",
  fallo_completo: "Fallo leído completo",
  resumen_oficial: "Extracto del Poder Judicial",
  prensa: "Extracto en prensa jurídica",
};

export const dia = (fecha: string) => fechaCorta(new Date(`${fecha}T00:00:00Z`));

export function Enlace({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cx(enlace, "font-medium")}>
      {children}
      <ExternalLink size={14} strokeWidth={1.75} aria-hidden className="ml-1 inline align-[-2px]" />
      <span className="sr-only"> (se abre en otra pestaña)</span>
    </a>
  );
}

export function Referencia({ fuente }: { fuente: FuenteRevisada }) {
  return (
    <div className="max-w-[76ch] rounded-fila bg-hundido px-4 py-3">
      <Enlace href={fuente.enlace}>{fuente.nombre}</Enlace>
      <p className="mt-1">{fuente.dice}</p>
      {fuente.cita && <blockquote className="mt-2 border-l-2 border-borde-fuerte pl-3 text-15 text-texto-suave">&quot;{fuente.cita}&quot;</blockquote>}
      <p className="mt-2 text-13 text-texto-suave">
        {fuente.fecha && `Del ${dia(fuente.fecha)}. `}
        {LEIDO[fuente.leido]}
        {fuente.revision === "al_dia" ? ", comprobado hoy." : `, revisado el ${dia(fuente.revisadaEl)}.`}
        {fuente.revision === "cambio" && <span className="font-medium text-mal"> El texto vigente ya no dice esto: hay que volver a leerlo.</span>}
      </p>
    </div>
  );
}

/** Lo que se abre solo si alguien quiere el detalle. `liviano`: dentro de otro bloque, sin marco propio. */
export function Plegado({ titulo, abierto = false, liviano = false, children }: { titulo: string; abierto?: boolean; liviano?: boolean; children: ReactNode }) {
  return (
    <details open={abierto} className={cx("group", liviano ? "mt-3 border-t border-borde" : "rounded-bloque border border-borde bg-superficie")}>
      <summary
        className={cx(
          "flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-bloque py-3 font-medium [&::-webkit-details-marker]:hidden",
          !liviano && "px-5",
        )}
      >
        {titulo}
        <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="text-texto-tenue transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <div className={cx(!liviano && "px-5 pb-5")}>{children}</div>
    </details>
  );
}
