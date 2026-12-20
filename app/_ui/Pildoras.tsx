"use client";

import { ChevronDown, ChevronLeft, ChevronRight, FileText } from "lucide-react";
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

/**
 * El documento abierto, con un menú para cambiar a otro y flechas para pasar al anterior o al
 * siguiente. Con ocho documentos de nombre largo, una fila de pestañas se apila y empuja la hoja
 * hacia abajo; el menú ocupa una sola línea.
 */
export function MenuDeArchivos({ opciones, activa, rotulo }: { opciones: Pildora[]; activa: string; rotulo: string }) {
  const menu = useRef<HTMLDetailsElement>(null);
  const indice = Math.max(0, opciones.findIndex(({ clave }) => clave === activa));
  const elegida = opciones[indice];

  // Se cierra al tocar fuera, con Escape y al elegir.
  useEffect(() => {
    const cerrar = (evento: Event) => {
      const nodo = menu.current;
      if (!nodo?.open) return;
      if (evento instanceof KeyboardEvent ? evento.key === "Escape" : !nodo.contains(evento.target as Node)) nodo.open = false;
    };
    document.addEventListener("pointerdown", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("pointerdown", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, []);
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [activa]);

  if (!elegida) return null;
  const vecino = (paso: 1 | -1) => opciones[indice + paso];
  const flecha = (paso: 1 | -1) => {
    const otra = vecino(paso);
    const Icono = paso === 1 ? ChevronRight : ChevronLeft;
    const clase = "flex size-10 shrink-0 items-center justify-center rounded-fila border border-borde bg-superficie";
    return otra ? (
      <Link
        href={otra.href}
        scroll={false}
        aria-label={`${paso === 1 ? "Siguiente" : "Anterior"}: ${otra.nombre}`}
        title={otra.nombre}
        className={cx(clase, "text-texto-suave hover:border-borde-fuerte hover:text-texto")}
      >
        <Icono size={16} aria-hidden />
      </Link>
    ) : (
      <span aria-hidden className={cx(clase, "text-texto-tenue opacity-50")}>
        <Icono size={16} />
      </span>
    );
  };
  const marcas = (opcion: Pildora) => (
    <>
      {opcion.nota && <span className="shrink-0 rounded-full bg-ojo-suave px-2 py-0.5 text-13 font-normal text-texto">{opcion.nota}</span>}
      {opcion.alerta && (
        <span className="size-2 shrink-0 rounded-full bg-mal">
          <span className="sr-only">Tiene algo observado</span>
        </span>
      )}
    </>
  );

  return (
    <nav aria-label={rotulo} className="flex items-center gap-2 py-1">
      {flecha(-1)}
      <details ref={menu} className="group relative min-w-0 flex-1">
        <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-fila border border-primario bg-primario-suave px-3 text-15 font-medium [&::-webkit-details-marker]:hidden">
          <FileText size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-primario" />
          <span className="min-w-0 truncate" title={elegida.nombre}>
            {elegida.nombre}
          </span>
          {marcas(elegida)}
          <span className="ml-auto shrink-0 pl-2 text-13 font-normal text-texto-suave tabular-nums">
            {indice + 1} de {opciones.length}
          </span>
          <ChevronDown size={16} aria-hidden className="shrink-0 text-texto-suave transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <ul className="absolute top-full left-0 z-20 mt-1 w-max max-w-[min(26rem,80vw)] min-w-full max-h-[60dvh] overflow-y-auto rounded-fila border border-borde bg-superficie p-1 shadow-lg">
          {opciones.map((opcion, posicion) => {
            const esta = opcion.clave === activa;
            return (
              <li key={opcion.clave}>
                <Link
                  href={opcion.href}
                  scroll={false}
                  aria-current={esta ? "true" : undefined}
                  className={cx(
                    "flex min-h-10 items-center gap-2 rounded-chico px-2.5 py-1.5 text-15",
                    esta ? "bg-primario-suave font-medium text-texto" : "text-texto-suave hover:bg-hundido hover:text-texto",
                  )}
                >
                  <span className="w-5 shrink-0 text-right text-13 text-texto-tenue tabular-nums">{posicion + 1}</span>
                  <span className="min-w-0 flex-1 text-pretty">{opcion.nombre}</span>
                  {marcas(opcion)}
                </Link>
              </li>
            );
          })}
        </ul>
      </details>
      {flecha(1)}
    </nav>
  );
}
