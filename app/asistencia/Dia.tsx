import type { ReactNode } from "react";
import { boton, campoEnLinea } from "@/app/_ui/estilos";

/** Elegir qué día se mira. Va en el encabezado; `children` son otros campos del mismo filtro. */
export function ElegirDia({ fecha, hoy, children }: { fecha: string; hoy: string; children?: ReactNode }) {
  return (
    <form method="get" className="flex flex-wrap items-center gap-2">
      {children}
      <input
        type="date"
        name="fecha"
        aria-label="Día"
        defaultValue={fecha}
        max={hoy}
        className={campoEnLinea}
      />
      <button className={boton("secundario")}>Ver ese día</button>
    </form>
  );
}
