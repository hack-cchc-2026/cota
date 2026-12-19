"use client";

import { Printer } from "lucide-react";
import { useEffect } from "react";
import { boton } from "@/app/_ui/estilos";

/** Abre el diálogo de impresión: al entrar, si se pidió, y cada vez que se aprieta el botón. */
export function Imprimir({ alEntrar }: { alEntrar: boolean }) {
  useEffect(() => {
    if (!alEntrar) return;
    // Se deja pintar la hoja antes de abrir el diálogo, o sale en blanco.
    const espera = setTimeout(() => window.print(), 300);
    return () => clearTimeout(espera);
  }, [alEntrar]);
  return (
    <button type="button" onClick={() => window.print()} className={boton("principal")}>
      <Printer aria-hidden size={16} strokeWidth={1.75} />
      Imprimir
    </button>
  );
}
