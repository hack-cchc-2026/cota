"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { boton } from "./estilos";

/** Copia una dirección de la plataforma, completa, para pegarla en un mensaje. */
export function Copiar({ ruta, nombre = "Copiar enlace" }: { ruta: string; nombre?: string }) {
  const [copiado, setCopiado] = useState(false);
  const Icono = copiado ? Check : Copy;
  return (
    <button
      type="button"
      className={boton("secundario", "chico")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(new URL(ruta, window.location.origin).href);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        } catch {
          // Sin permiso para el portapapeles, la dirección sigue escrita al lado para copiarla a mano.
        }
      }}
    >
      <Icono aria-hidden size={14} strokeWidth={1.75} />
      {copiado ? "Copiado" : nombre}
    </button>
  );
}
