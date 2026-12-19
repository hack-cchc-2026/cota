"use client";

import { useEffect, useRef } from "react";
import { cx } from "./estilos";

const TONO = {
  // Lo que se eligió mirar: un dato leído o una cita.
  elegida: "bg-primario-suave decoration-primario",
  // Lo que impide el ingreso y lo que falta completar, marcados desde que se abre el documento.
  mal: "bg-mal/15 decoration-mal",
  ojo: "bg-ojo/25 decoration-ojo",
} as const;
export type Tono = keyof typeof TONO;

/**
 * Un pasaje marcado dentro del documento. Con `mover`, el documento se desliza hasta él: solo
 * la hoja cuando recién se abre, y también la página cuando alguien lo eligió.
 */
export function Marcado({
  children,
  tono = "elegida",
  mover = false,
  elegida = false,
  titulo,
}: {
  children: string;
  tono?: Tono;
  mover?: false | "hoja" | "pagina";
  elegida?: boolean;
  titulo?: string;
}) {
  const marca = useRef<HTMLElement>(null);
  useEffect(() => {
    const hoja = marca.current?.closest<HTMLElement>("[data-hoja]");
    if (!mover || !marca.current || !hoja) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // Se mueve la hoja, no la página: el encabezado y el veredicto se quedan donde están.
    const arriba = marca.current.getBoundingClientRect().top - hoja.getBoundingClientRect().top + hoja.scrollTop;
    hoja.scrollTo({ top: arriba - hoja.clientHeight / 2 + marca.current.offsetHeight / 2, behavior });
    if (mover === "pagina") hoja.scrollIntoView({ block: "nearest", behavior });
  }, [children, mover]);
  return (
    <mark
      ref={marca}
      title={titulo}
      className={cx(
        "rounded-[3px] box-decoration-clone px-0.5 text-inherit underline decoration-2 underline-offset-4",
        TONO[tono],
        elegida && tono !== "elegida" && "outline-2 outline-offset-1 outline-primario",
      )}
    >
      {children}
    </mark>
  );
}
