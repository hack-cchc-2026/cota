"use client";

import { useState } from "react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { areaDeTexto, boton, campo, cx, rotulo } from "@/app/_ui/estilos";

const pesos = (monto: number) => `$${monto.toLocaleString("es-CL")}`;

/**
 * El monto que se va a aplicar. Parte en lo que tiene respaldo y no deja pasar de ahí; si se baja,
 * pide por qué. El servidor vuelve a revisar lo mismo.
 */
export function Aplicar({
  aprobar,
  volver,
  tope,
  propuesto,
  la,
}: {
  aprobar: (datos: FormData) => Promise<void>;
  volver: string;
  tope: number;
  propuesto: number;
  la: string;
}) {
  const [escrito, setEscrito] = useState(tope.toLocaleString("es-CL"));
  const monto = Number(escrito.replace(/[.$\s]/g, ""));
  const valido = Number.isInteger(monto) && monto > 0;
  const pasado = valido && monto > tope;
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
            ? `No se puede: lo respaldado llega hasta ${pesos(tope)}.`
            : `Máximo con respaldo: ${pesos(tope)}.`}
      </p>
      {cambio && (
        <label className={rotulo}>
          Por qué lo cambias
          <textarea name="motivo" required minLength={15} maxLength={600} rows={2} className={areaDeTexto} />
        </label>
      )}
      <BotonDeEnvio disabled={!valido || pasado} className={boton("principal")}>
        Aprobar {la}
      </BotonDeEnvio>
    </form>
  );
}
