"use client";

import { LoaderCircle } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { cx } from "./estilos";

/**
 * El botón que envía un formulario de la plataforma. Mientras la acción corre queda apagado y
 * gira un ícono: se nota que el clic llegó y no se puede mandar lo mismo dos veces.
 */
export function BotonDeEnvio({ children, className, onClick, disabled, ...resto }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  // En un formulario con dos botones (aprobar y rechazar), el ícono va solo en el que se apretó.
  const [apretado, setApretado] = useState(false);
  return (
    <button
      type="submit"
      {...resto}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      onClick={(evento) => {
        setApretado(true);
        onClick?.(evento);
      }}
      onBlur={() => !pending && setApretado(false)}
      className={cx("relative", className)}
    >
      <span className={cx("contents", pending && apretado && "invisible")}>{children}</span>
      {pending && apretado && (
        <span className="visible absolute inset-0 flex items-center justify-center">
          <LoaderCircle size={18} strokeWidth={2} aria-hidden className="motion-safe:animate-spin" />
          <span className="sr-only">Enviando…</span>
        </span>
      )}
    </button>
  );
}
