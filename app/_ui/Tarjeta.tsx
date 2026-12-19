import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CONSECUENCIA, type Consecuencia } from "./consecuencia";
import { cx } from "./estilos";

const TARJETA = "rounded-bloque border border-borde bg-superficie";

/** Un bloque del tablero: su título con ícono, una acción a la derecha y el contenido. */
export function Tarjeta({
  id,
  titulo,
  icono: Icono,
  punto,
  cuenta,
  detalle,
  accion,
  children,
  className,
}: {
  id: string;
  titulo: string;
  icono?: LucideIcon;
  /** En vez de ícono, el punto de color de un estado. */
  punto?: string;
  cuenta?: number;
  /** Una frase bajo el título: qué significa el bloque o qué toca hacer. */
  detalle?: string;
  accion?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cx(TARJETA, "@container", className)}>
      <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-2.5">
        <div className="min-w-0">
          <h2 id={id} className="flex items-center gap-2.5 text-16 font-medium">
            {Icono && <Icono aria-hidden className="size-[18px] text-texto-tenue" strokeWidth={1.75} />}
            {punto && <span aria-hidden className={cx("size-2 shrink-0 rounded-full", punto)} />}
            {titulo}
            {cuenta != null && cuenta > 0 && <span className="text-13 font-normal text-texto-tenue tabular-nums">{cuenta}</span>}
          </h2>
          {detalle && <p className="mt-0.5 text-15 text-texto-suave">{detalle}</p>}
        </div>
        {accion}
      </header>
      <div className="px-5 pb-2">{children}</div>
    </section>
  );
}

/** Una cifra del día: qué es, cuánto es y, debajo, lo que la explica o lo que se puede hacer. */
export function Indicador({
  rotulo,
  icono: Icono,
  valor,
  sufijo,
  children,
}: {
  rotulo: string;
  icono: LucideIcon;
  valor: string;
  sufijo?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cx(TARJETA, "flex min-w-0 flex-col p-5")}>
      <p className="flex items-center gap-2 text-15 text-texto-suave">
        <Icono aria-hidden className="size-4 text-texto-tenue" strokeWidth={1.75} />
        {rotulo}
      </p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className="text-28 font-medium tabular-nums">{valor}</span>
        {sufijo && <span className="text-15 text-texto-suave">{sufijo}</span>}
      </p>
      {children && <div className="mt-auto pt-3 text-13 text-texto-suave">{children}</div>}
    </div>
  );
}

const TINTE: Record<Consecuencia, string> = {
  no_entra: "bg-mal-suave",
  rechazado: "bg-mal-suave",
  falta: "bg-ojo-suave",
  por_aprobar: "bg-bien-suave",
  en_obra: "bg-bien-suave",
  en_revision: "bg-hundido",
  sin_documentos: "bg-hundido",
};

// En una fila compacta el estado va en dos o tres palabras; la frase completa queda en la lista.
const CORTO: Record<Consecuencia, string> = {
  no_entra: "No puede entrar",
  rechazado: "Rechazado",
  falta: "Le falta algo",
  por_aprobar: "Listo para entrar",
  en_obra: "Puede entrar",
  en_revision: "En revisión",
  sin_documentos: "Sin documentos",
};

/** El estado de un trabajador en una fila compacta: el punto, la palabra y un fondo suave. */
export function Pildora({ consecuencia }: { consecuencia: Consecuencia }) {
  const { punto } = CONSECUENCIA[consecuencia];
  const nombre = CORTO[consecuencia];
  return (
    <span className={cx("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-13 font-medium whitespace-nowrap", TINTE[consecuencia])}>
      <span aria-hidden className={cx("size-1.5 shrink-0 rounded-full", punto)} />
      {nombre}
    </span>
  );
}

/** Las iniciales de una persona, para reconocerla de un vistazo en una lista. */
export function Iniciales({ nombre }: { nombre: string }) {
  const [primero = "", segundo = ""] = nombre.trim().split(/\s+/);
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primario-suave text-13 font-medium text-primario">
      {(primero.charAt(0) + segundo.charAt(0)).toUpperCase()}
    </span>
  );
}
