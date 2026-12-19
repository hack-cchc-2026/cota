"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { boton, cx } from "./estilos";

const CAJA = {
  cargado: "border-transparent bg-bien-suave",
  falta: "border-borde-fuerte bg-superficie hover:border-texto-tenue",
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
        "flex min-w-0 cursor-pointer items-center gap-3 rounded-fila border px-3.5 py-3 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primario",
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
          {!listo && estado === "falta" && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-ojo" />}
          <span className="truncate">{listo ? `Para subir: ${elegidos.join(", ")}` : detalle}</span>
        </span>
      </span>
      <span className={boton(cargado && !listo ? "fantasma" : "secundario", "chico")}>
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
