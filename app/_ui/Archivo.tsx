"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { boton, cx } from "./estilos";

const CAJA = {
  cargado: "border-transparent bg-bien-suave",
  // Lo que falta es lo que hay que hacer en el panel: lleva el borde y el botón de la acción principal.
  falta: "border-primario bg-superficie shadow-[inset_3px_0_0_var(--color-primario)]",
  opcional: "border-borde bg-superficie hover:border-borde-fuerte",
} as const;

/**
 * Un archivo por subir, como una fila: qué documento es, si ya está cargado o falta, y el
 * botón para elegirlo. Cuando se elige, la fila muestra el nombre del archivo.
 */
export function Archivo({
  name,
  nombre,
  estado,
  detalle,
  accept,
  multiple = false,
}: {
  name: string;
  nombre: string;
  estado: keyof typeof CAJA;
  /** Una frase bajo el nombre: qué se espera en esta fila. */
  detalle: string;
  accept: string;
  multiple?: boolean;
}) {
  const [elegidos, setElegidos] = useState<string[]>([]);
  const listo = elegidos.length > 0;
  const cargado = estado === "cargado";
  return (
    <label
      className={cx(
        "flex cursor-pointer items-center gap-3 rounded-fila border px-3.5 py-3 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primario",
        listo ? "border-primario bg-primario-suave" : CAJA[estado],
      )}
    >
      {(cargado || listo) && (
        <span
          aria-hidden
          className={cx("flex size-5 shrink-0 items-center justify-center rounded-full text-white", listo ? "bg-primario" : "bg-bien")}
        >
          <Check size={13} strokeWidth={2.5} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{nombre}</span>
        <span className="flex items-center gap-1.5 text-13 text-texto-suave">
          <span className={cx("truncate", !listo && estado === "falta" && "font-medium text-texto")}>
            {listo ? `Para subir: ${elegidos.join(", ")}` : detalle}
          </span>
        </span>
      </span>
      <span className={boton(listo ? "secundario" : cargado ? "fantasma" : estado === "falta" ? "principal" : "secundario", listo || estado !== "falta" ? "chico" : "medio")}>
        {listo ? "Cambiar" : cargado ? "Reemplazar" : "Elegir archivo"}
      </span>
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
