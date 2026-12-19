"use client";

import { FileText } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";
import { cx } from "./estilos";

export type Pildora = {
  clave: string;
  href: string;
  nombre: string;
  cuenta?: number;
  /** En un archivo: una palabra que dice qué es («Borrador»). */
  nota?: string;
  /** En un archivo: un punto rojo si en él hay algo observado. */
  alerta?: boolean;
};

/**
 * Opciones en una fila: como píldoras para filtrar una lista, como pestañas o como archivos
 * para cambiar de documento. En el teléfono la fila se desliza con el dedo; con más espacio, lo
 * que no cabe baja a otra línea, para que ninguna opción quede escondida. La marca de la elegida se desliza hasta la siguiente.
 */
export function Pildoras({
  opciones,
  activa,
  rotulo,
  forma = "pildora",
}: {
  opciones: Pildora[];
  activa: string;
  rotulo: string;
  forma?: "pildora" | "pestana" | "archivo";
}) {
  const grupo = useId();
  const pestana = forma === "pestana";
  const archivo = forma === "archivo";
  const fila = useRef<HTMLElement>(null);

  // Si las opciones no caben, la fila se desliza sola hasta la elegida.
  useEffect(() => {
    const elegida = fila.current?.querySelector<HTMLElement>("[aria-current]");
    if (!fila.current || !elegida) return;
    const { left, right } = elegida.getBoundingClientRect();
    const marco = fila.current.getBoundingClientRect();
    if (left < marco.left || right > marco.right) {
      fila.current.scrollTo({ left: fila.current.scrollLeft + left - marco.left - 16 });
    }
  }, [activa]);

  return (
    <nav ref={fila} aria-label={rotulo} className={cx("overflow-x-auto [scrollbar-width:none]", pestana ? "border-b border-borde" : "-mx-1 px-1 py-1")}>
      <ul className={cx("flex w-max", pestana ? "gap-5" : archivo ? "gap-2 md:w-auto md:flex-wrap" : "gap-1 md:w-auto md:flex-wrap")}>
        {opciones.map((opcion) => {
          const elegida = opcion.clave === activa;
          return (
            <li key={opcion.clave}>
              <Link
                href={opcion.href}
                scroll={false}
                aria-current={elegida ? "true" : undefined}
                className={cx(
                  "relative flex items-center gap-2 text-15 whitespace-nowrap transition-colors duration-150",
                  pestana ? "h-10 focus-visible:-outline-offset-2" : archivo ? "h-10 rounded-fila border px-3" : "h-9 rounded-full px-3.5 max-md:h-11",
                  archivo &&
                    (elegida ? "border-primario bg-primario-suave font-medium" : "border-borde bg-superficie hover:border-borde-fuerte"),
                  elegida ? (pestana || archivo ? "text-texto" : "text-primario") : "text-texto-suave hover:text-texto",
                )}
              >
                {archivo && (
                  <FileText
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden
                    className={cx("shrink-0", elegida ? "text-primario" : "text-texto-tenue")}
                  />
                )}
                {elegida && !archivo && (
                  <motion.span
                    layoutId={grupo}
                    className={pestana ? "absolute inset-x-0 bottom-0 h-0.5 bg-primario" : "absolute inset-0 rounded-full bg-primario-suave"}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
                <span
                  className={cx("relative", (pestana || archivo) && "max-w-56 truncate")}
                  title={pestana || archivo ? opcion.nombre : undefined}
                >
                  {opcion.nombre}
                </span>
                {opcion.nota && <span className="rounded-full bg-ojo-suave px-2 py-0.5 text-13 font-normal text-texto">{opcion.nota}</span>}
                {opcion.alerta && (
                  <span className="size-2 shrink-0 rounded-full bg-mal">
                    <span className="sr-only">Tiene algo observado</span>
                  </span>
                )}
                {opcion.cuenta !== undefined && (
                  <span className={cx("relative text-13 tabular-nums", elegida ? "text-primario" : "text-texto-tenue")}>
                    {opcion.cuenta}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
