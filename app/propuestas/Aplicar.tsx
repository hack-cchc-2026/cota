"use client";

import { useState } from "react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { areaDeTexto, boton, campo, cx, rotulo } from "@/app/_ui/estilos";

const pesos = (monto: number) => `$${monto.toLocaleString("es-CL")}`;

/**
 * El monto que se va a aplicar. Parte en lo que tiene respaldo y, si no hay, en lo que calculó el
 * agente. Lo que pasa de lo respaldado se advierte; más allá de lo calculado no deja. El servidor vuelve a revisar lo mismo.
 */
export function Aplicar({
  aprobar,
  volver,
  tope,
  limite,
  propuesto,
  la,
}: {
  aprobar: (datos: FormData) => Promise<void>;
  volver: string;
  tope: number | null;
  limite: number;
  propuesto: number;
  la: string;
}) {
  const [escrito, setEscrito] = useState((tope ?? limite).toLocaleString("es-CL"));
  const monto = Number(escrito.replace(/[.$\s]/g, ""));
  const valido = Number.isInteger(monto) && monto > 0;
  const pasado = valido && monto > limite;
  const estimado = valido && !pasado && monto > (tope ?? 0);
  const cambio = valido && !pasado && monto !== tope && monto !== propuesto;
  return (
    <form action={aprobar} className="max-w-md space-y-3">
      <input type="hidden" name="volver" value={volver} />
      <label className={rotulo}>
        Monto a aplicar, en pesos
        <input
          name="monto"
          inputMode="numeric"
          required
          value={escrito}
          onChange={(e) => setEscrito(e.target.value)}
          aria-invalid={!valido || pasado}
          aria-describedby="ayuda-monto"
          className={cx(campo, "tabular-nums")}
        />
      </label>
      <p id="ayuda-monto" role="status" className={cx("text-13", pasado || !valido ? "font-medium text-mal" : "text-texto-suave")}>
        {!valido
          ? "Escribe un monto en pesos, mayor que cero."
          : pasado
            ? `No se puede: el cálculo del agente llega hasta ${pesos(limite)}.`
            : tope === null
              ? "Ningún papel muestra este monto todavía."
              : `Con respaldo, hasta ${pesos(tope)}.`}
      </p>
      {estimado && (
        <p role="alert" className="rounded-fila bg-ojo-suave px-4 py-3 text-15">
          <span className="font-medium">
            {tope === null ? "Es una estimación, sin un papel que la respalde." : `${pesos(monto - tope)} son una estimación, sin un papel que los respalde.`}
          </span>{" "}
          Si la apruebas y se debía menos, el contratista puede reclamar la diferencia.
        </p>
      )}
      {cambio && (
        <label className={rotulo}>
          Por qué lo cambias
          <textarea name="motivo" required minLength={15} maxLength={600} rows={2} className={areaDeTexto} />
        </label>
      )}
      <BotonDeEnvio disabled={!valido || pasado} className={boton("principal")}>
        {estimado ? `Aprobar ${la} igual` : `Aprobar ${la}`}
      </BotonDeEnvio>
    </form>
  );
}
