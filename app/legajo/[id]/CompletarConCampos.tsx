"use client";

import { useState } from "react";
import { armar, escrito, type Plantilla } from "@/app/_ui/campos";
import { boton, campo, cx, rotulo } from "@/app/_ui/estilos";

const TIPO = { fecha: "date", pesos: "text", dia: "number", texto: "text" } as const;

/**
 * El borrador se completa llenando sus datos, no editando el texto: cada campo va a su lugar y
 * el texto se arma solo. Lo que el agente ya escribió desde el contrato marco no se toca.
 */
export function CompletarConCampos({
  plantilla,
  que,
  guardar,
}: {
  plantilla: Plantilla;
  que: string;
  guardar: (datos: FormData) => Promise<void>;
}) {
  const [valores, setValores] = useState<string[]>(() => plantilla.campos.map(() => ""));
  const llenos = plantilla.campos.filter((c, indice) => escrito(c.clase, valores[indice]) !== null).length;
  const total = plantilla.campos.length;
  const poner = (indice: number, valor: string) => setValores((antes) => antes.map((v, i) => (i === indice ? valor : v)));

  return (
    <form action={guardar} className="mt-3">
      <input type="hidden" name="texto" value={armar(plantilla, valores)} />
      <div className="grid gap-x-4 gap-y-3 @2xl:grid-cols-2">
        {plantilla.campos.map((c, indice) => {
          const id = `campo-${indice}`;
          const largo = c.clase === "texto" && Boolean(c.ejemplo && c.ejemplo.length > 40);
          const malo = valores[indice].trim() !== "" && escrito(c.clase, valores[indice]) === null;
          return (
            <div key={id} className={cx(largo && "@2xl:col-span-2")}>
              <label htmlFor={id} className={rotulo}>
                {c.etiqueta}
              </label>
              <div className="relative">
                {c.clase === "pesos" && (
                  <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-15 text-texto-suave">
                    $
                  </span>
                )}
                <input
                  id={id}
                  type={TIPO[c.clase]}
                  inputMode={c.clase === "pesos" ? "numeric" : undefined}
                  min={c.clase === "dia" ? 1 : undefined}
                  max={c.clase === "dia" ? 31 : undefined}
                  placeholder={c.ejemplo ?? (c.clase === "pesos" ? "780.000" : c.clase === "dia" ? "Del 1 al 31" : undefined)}
                  value={valores[indice]}
                  onChange={(evento) => poner(indice, evento.target.value)}
                  aria-invalid={malo || undefined}
                  className={cx(campo, "bg-superficie", c.clase === "pesos" && "pl-7", malo && "border-mal")}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className={boton("principal")}>Guardar el {que}</button>
        <p className="text-13 text-texto-suave tabular-nums" aria-live="polite">
          {llenos === total
            ? `Listo: al guardar, el ${que} queda completo para enviarlo a firma o imprimirlo.`
            : `Llenaste ${llenos} de ${total}. Puedes guardar y seguir después.`}
        </p>
      </div>
    </form>
  );
}
