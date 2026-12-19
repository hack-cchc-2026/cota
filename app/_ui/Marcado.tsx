"use client";

import { useEffect, useRef } from "react";

/** La cita elegida, marcada dentro del documento. Al elegirla, el documento se mueve hasta ella. */
export function Marcado({ children }: { children: string }) {
  const marca = useRef<HTMLElement>(null);
  useEffect(() => {
    const hoja = marca.current?.closest<HTMLElement>("[data-hoja]");
    if (!marca.current || !hoja) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    // Se mueve la hoja, no la página: el encabezado y el veredicto se quedan donde están.
    const arriba = marca.current.getBoundingClientRect().top - hoja.getBoundingClientRect().top + hoja.scrollTop;
    hoja.scrollTo({ top: arriba - hoja.clientHeight / 2 + marca.current.offsetHeight / 2, behavior });
    hoja.scrollIntoView({ block: "nearest", behavior });
  }, [children]);
  return (
    <mark
      ref={marca}
      className="rounded-[3px] bg-primario-suave box-decoration-clone px-0.5 text-inherit underline decoration-primario decoration-2 underline-offset-4"
    >
      {children}
    </mark>
  );
}
