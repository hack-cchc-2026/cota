"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { boton, cx } from "./estilos";

/**
 * Un archivo por subir, como una fila: qué documento es, cómo está hoy y el botón para
 * elegirlo. Cuando se elige, la fila muestra el nombre del archivo.
 */
export function Archivo({
  name,
  nombre,
  estado,
  falta = false,
  accept,
  multiple = false,
}: {
  name: string;
  nombre: string;
  /** Cómo está hoy ese documento: «Ya está cargado», «Falta». */
  estado: string;
  falta?: boolean;
  accept: string;
  multiple?: boolean;
}) {
  const [elegidos, setElegidos] = useState<string[]>([]);
  const listo = elegidos.length > 0;
  return (
    <label
      className={cx(
        "flex cursor-pointer items-center gap-3 rounded-fila border px-3.5 py-3 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primario",
        listo ? "border-primario bg-primario-suave" : "border-borde hover:border-borde-fuerte",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{nombre}</span>
        <span className="flex items-center gap-1.5 text-13 text-texto-suave">
          {listo ? (
            <Check size={14} strokeWidth={2} aria-hidden className="shrink-0 text-primario" />
          ) : (
            falta && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-ojo" />
          )}
          <span className="truncate">{listo ? elegidos.join(", ") : estado}</span>
        </span>
      </span>
      <span className={boton("secundario", "chico")}>{listo ? "Cambiar" : "Elegir archivo"}</span>
      <input
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(evento) => setElegidos([...(evento.target.files ?? [])].map((archivo) => archivo.name))}
      />
    </label>
  );
}
