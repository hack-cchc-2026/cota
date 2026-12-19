"use client";

import { Printer } from "lucide-react";
import { boton } from "@/app/_ui/estilos";

/** El navegador imprime la página o la guarda como PDF; no se genera ningún archivo aparte. */
export function Imprimir() {
  return (
    <button type="button" onClick={() => window.print()} className={boton("principal")}>
      <Printer size={16} strokeWidth={1.75} aria-hidden />
      Imprimir o guardar como PDF
    </button>
  );
}
