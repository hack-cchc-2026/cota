"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { boton, cx } from "@/app/_ui/estilos";

export type ParaMarcar = { id: string; nombre: string; detalle: string; bloqueado: boolean };

/**
 * Las personas de la ficha, para marcar con un toque quién vino. Cada tarjeta es una casilla
 * de verdad (`vino-<id>`), así que el formulario se envía igual que siempre.
 */
export function Marcar({ personas, yaMarcados = [] }: { personas: ParaMarcar[]; yaMarcados?: string[] }) {
  const [vinieron, setVinieron] = useState<ReadonlySet<string>>(new Set(yaMarcados));
  const marcables = personas.filter(({ bloqueado }) => !bloqueado).map(({ id }) => id);
  const todos = marcables.length > 0 && marcables.every((id) => vinieron.has(id));

  const alternar = (id: string) =>
    setVinieron((antes) => {
      const ahora = new Set(antes);
      if (!ahora.delete(id)) ahora.add(id);
      return ahora;
    });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-texto-suave">
          <span className="font-medium text-texto tabular-nums">
            {vinieron.size} de {marcables.length}
          </span>{" "}
          marcados como presentes
        </p>
        {marcables.length > 1 && (
          <button type="button" className={boton("secundario", "chico")} onClick={() => setVinieron(new Set(todos ? [] : marcables))}>
            {todos ? "Desmarcar a todos" : "Marcar a todos"}
          </button>
        )}
      </div>
      <ul className="mt-3 grid gap-2 @xl:grid-cols-2">
        {personas.map(({ id, nombre, detalle, bloqueado }) => {
          const vino = vinieron.has(id);
          return (
            <li key={id}>
              <label
                className={cx(
                  "flex min-h-16 items-center gap-3.5 rounded-bloque border px-4 py-2.5 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario",
                  bloqueado
                    ? "border-borde bg-hundido text-texto-suave"
                    : vino
                      ? "cursor-pointer border-primario bg-primario-suave"
                      : "cursor-pointer border-borde-fuerte hover:border-texto-tenue",
                )}
              >
                <input
                  type="checkbox"
                  name={`vino-${id}`}
                  value="si"
                  checked={vino}
                  disabled={bloqueado}
                  onChange={() => alternar(id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cx(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
                    vino ? "border-primario bg-primario text-sobre-primario" : "border-borde-fuerte",
                  )}
                >
                  {vino && <Check size={16} strokeWidth={2.5} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{nombre}</span>
                  <span className="block text-13 text-texto-suave">{detalle}</span>
                </span>
                {vino && <span className="text-13 font-medium text-primario">Vino</span>}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
