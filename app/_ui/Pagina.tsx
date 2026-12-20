import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./estilos";

/**
 * El comienzo de toda pantalla, siempre en el mismo orden: a dónde se vuelve, el título,
 * una frase que dice cómo está lo que se mira y, a la derecha, las acciones.
 */
export function Encabezado({
  volver,
  titulo,
  estado,
  children,
}: {
  volver?: { href: string; nombre: string };
  titulo: ReactNode;
  estado?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header>
      {volver && (
        <Link
          href={volver.href}
          className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 rounded-full pr-2 text-13 max-md:h-11 max-md:text-15 text-texto-suave hover:text-texto"
        >
          <ChevronLeft size={16} strokeWidth={1.75} aria-hidden />
          {volver.nombre}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-28 font-medium text-balance">{titulo}</h1>
          {estado && <p className="mt-1.5 max-w-[72ch] text-16 text-texto-suave">{estado}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

const TONO = {
  ojo: "bg-ojo-suave",
  mal: "bg-mal-suave",
  bien: "bg-bien-suave",
  neutro: "bg-hundido",
} as const;

const PUNTO = { ojo: "bg-ojo", mal: "bg-mal", bien: "bg-bien", neutro: "bg-texto-tenue" } as const;

/** Un aviso teñido. Solo existe cuando algo espera una decisión o salió mal. */
export function Aviso({
  tono = "ojo",
  children,
  className,
}: {
  tono?: keyof typeof TONO;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tono === "mal" ? "alert" : "status"}
      className={cx("flex gap-3 rounded-bloque px-4 py-3 text-15 text-texto", TONO[tono], className)}
    >
      <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 rounded-full", PUNTO[tono])} />
      <div className="min-w-0 max-w-[72ch]">{children}</div>
    </div>
  );
}

/**
 * El resumen escrito de una pantalla: un titular y hasta tres frases más. Sale de reglas sobre
 * los datos, así que el mismo dato da siempre la misma frase. Si no hay nada que decir, no existe.
 */
export function Resumen({ frases, tono = "ojo", className }: { frases: string[]; tono?: keyof typeof TONO; className?: string }) {
  const [titular, ...resto] = frases.slice(0, 4);
  if (!titular) return null;
  return (
    <Aviso tono={tono} className={className}>
      <p className="font-medium">{titular}</p>
      {resto.map((frase) => (
        <p key={frase} className="mt-0.5 text-texto-suave">
          {frase}
        </p>
      ))}
    </Aviso>
  );
}

export type Cifra = { rotulo: string; valor: number | string; detalle?: string };

/** Las cifras de una pantalla: una franja horizontal separada por líneas finas, sin tarjetas. */
export function Cifras({ cifras, className }: { cifras: Cifra[]; className?: string }) {
  return (
    <dl
      className={cx(
        "grid grid-cols-2 gap-px overflow-hidden border-y border-borde bg-borde @2xl:grid-flow-col @2xl:auto-cols-fr @2xl:grid-cols-none",
        className,
      )}
    >
      {cifras.map((cifra) => (
        <div key={cifra.rotulo} className="bg-superficie py-4 pr-4 pl-4 first:pl-0 @max-2xl:odd:pl-0">
          <dt className="text-13 text-texto-suave">{cifra.rotulo}</dt>
          <dd className="mt-1 text-34 tabular-nums">{cifra.valor}</dd>
          {cifra.detalle && <dd className="mt-0.5 text-13 text-texto-tenue">{cifra.detalle}</dd>}
        </div>
      ))}
    </dl>
  );
}

/**
 * Dos formas de ver a la misma gente: por lo que significa su estado o documento por documento.
 * Va en el encabezado, del lado de las acciones.
 */
export function Vistas({ activa }: { activa: "estado" | "documento" }) {
  const vistas = [
    { clave: "estado", href: "/trabajadores", nombre: "Por estado" },
    { clave: "documento", href: "/expediente", nombre: "Por documento" },
  ] as const;
  return (
    <nav aria-label="Forma de ver a los trabajadores" className="flex rounded-full bg-hundido p-0.5">
      {vistas.map((vista) => (
        <Link
          key={vista.clave}
          href={vista.href}
          aria-current={vista.clave === activa ? "page" : undefined}
          className={cx(
            "flex h-10 items-center rounded-full px-4 text-15 whitespace-nowrap transition-colors duration-150",
            vista.clave === activa ? "bg-superficie font-medium text-texto" : "text-texto-suave hover:text-texto",
          )}
        >
          {vista.nombre}
        </Link>
      ))}
    </nav>
  );
}

/** Una pantalla o una lista sin nada todavía: una frase que dice qué va ahí y cómo empezar. */
export function Vacio({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-bloque border border-dashed border-borde-fuerte px-6 py-12 text-center">
      <p className="max-w-[48ch] text-16 text-texto-suave">{children}</p>
      {accion}
    </div>
  );
}

/** «Rosa», «Rosa y Luis», «Rosa, Luis y Marta», «Rosa, Luis y 3 más». */
export function enumerar(nombres: string[], tope = 3): string {
  if (nombres.length <= 1) return nombres[0] ?? "";
  const vistos = nombres.length > tope ? nombres.slice(0, tope - 1) : nombres.slice(0, -1);
  const ultimo = nombres.length > tope ? `${nombres.length - vistos.length} más` : nombres.at(-1)!;
  return `${vistos.join(", ")} y ${ultimo}`;
}
