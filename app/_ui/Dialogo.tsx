"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { boton, cx } from "./estilos";

type Variante = Parameters<typeof boton>[0];
type Tamano = Parameters<typeof boton>[1];

const FORMA = {
  centro:
    "top-1/2 left-1/2 max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-grande transition-[opacity,scale] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
  // Entra desde la derecha y deja a la vista la pantalla de la que salió.
  lateral:
    "inset-y-0 right-0 w-[min(30rem,100vw)] transition-transform data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full",
} as const;

/**
 * Un botón que abre un diálogo con un formulario. Quien lo usa le cambia la `key` cuando la
 * acción resulta: así vuelve cerrado. Si la acción falla, sigue abierto con el error a la vista.
 */
export function Dialogo({
  abrir,
  variante = "secundario",
  tamano = "medio",
  forma = "centro",
  titulo,
  descripcion,
  children,
}: {
  abrir: string;
  variante?: Variante;
  tamano?: Tamano;
  forma?: keyof typeof FORMA;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const cuerpo = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={abierto} onOpenChange={setAbierto}>
      <Dialog.Trigger className={boton(variante, tamano)}>{abrir}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-30 bg-velo transition-opacity duration-200 ease-salida data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          // Al abrir, el cursor queda en el primer campo y no en el botón de cerrar.
          initialFocus={() =>
            (forma === "centro" && cuerpo.current?.querySelector<HTMLElement>("select, textarea, input:not([type=hidden])")) || true
          }
          className={cx("fixed z-40 overflow-y-auto bg-superficie p-6 shadow-flota duration-200 ease-salida", FORMA[forma])}
        >
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-19 font-medium">{titulo}</Dialog.Title>
            <Dialog.Close
              aria-label="Cerrar"
              className="-mt-2 -mr-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-texto-suave hover:bg-hundido hover:text-texto"
            >
              <X size={20} strokeWidth={1.75} aria-hidden />
            </Dialog.Close>
          </div>
          {descripcion && (
            <Dialog.Description className="mt-1.5 text-15 text-texto-suave">{descripcion}</Dialog.Description>
          )}
          <div ref={cuerpo} className="mt-5">
            {children}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
