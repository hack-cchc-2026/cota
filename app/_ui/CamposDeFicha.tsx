import type { ReactNode } from "react";

export type Campo = { rotulo: string; valor: ReactNode };

/** Los datos de una ficha, siempre en el mismo orden: el rótulo a un lado y lo que dice al otro. */
export function Campos({ campos }: { campos: (Campo | false | null | undefined)[] }) {
  return (
    <dl className="grid gap-x-5 gap-y-0.5 text-15 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-y-1.5">
      {campos.map(
        (campo) =>
          campo && (
            <div key={campo.rotulo} className="contents">
              <dt className="text-texto-suave max-sm:mt-1.5 max-sm:text-13">{campo.rotulo}</dt>
              <dd className="min-w-0 text-pretty whitespace-pre-line">{campo.valor}</dd>
            </div>
          ),
      )}
    </dl>
  );
}
