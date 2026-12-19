"use client";

import { MessageSquare, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { MensajeDelChat } from "@/lib/avisos/chat";
import { boton, cx, enlace } from "./estilos";
import { momentoCorto } from "./formato";

const TIPO = { aviso: "Aviso", recordatorio: "Recordatorio", escalamiento: "Para resolver" } as const;
const CADA_MS = 15_000;
const ANCHO = "(min-width: 80rem)";

/**
 * El chat de la obra: los avisos del agente leídos como conversación, siempre a la vista.
 * En pantalla ancha va fijo a la derecha; en teléfono se abre con un botón. Es solo de
 * lectura. Cuando llega algo y nadie lo está mirando, la pestaña dice cuántos hay.
 */
export function Chat({ iniciales, esContratista }: { iniciales: MensajeDelChat[]; esContratista: boolean }) {
  const [mensajes, setMensajes] = useState(iniciales);
  const [abierto, setAbierto] = useState(false);
  const [nuevos, setNuevos] = useState(0);
  const conocidos = useRef(new Set(iniciales.map((m) => m.id)));
  const abiertoAhora = useRef(abierto);
  const fin = useRef<HTMLDivElement>(null);
  const titulo = useRef("");

  useEffect(() => {
    abiertoAhora.current = abierto;
  }, [abierto]);

  useEffect(() => {
    const aLaVista = () => !document.hidden && (window.matchMedia(ANCHO).matches || abiertoAhora.current);

    async function revisar() {
      try {
        const respuesta = await fetch("/api/chat", { cache: "no-store" });
        if (!respuesta.ok) return;
        const { mensajes: ahora } = (await respuesta.json()) as { mensajes: MensajeDelChat[] };
        const llegaron = ahora.filter((m) => !conocidos.current.has(m.id));
        if (llegaron.length === 0) return;
        llegaron.forEach((m) => conocidos.current.add(m.id));
        setMensajes(ahora);
        if (!aLaVista()) setNuevos((n) => n + llegaron.length);
      } catch {
        // Sin conexión no hay nada que avisar: se vuelve a intentar en la próxima vuelta.
      }
    }

    const alVolver = () => {
      if (aLaVista()) setNuevos(0);
    };
    const reloj = setInterval(revisar, CADA_MS);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  useEffect(() => {
    if (nuevos > 0) {
      if (!titulo.current) titulo.current = document.title;
      document.title = `(${nuevos}) ${nuevos === 1 ? "Mensaje nuevo" : "Mensajes nuevos"} · ${titulo.current}`;
    } else if (titulo.current) {
      document.title = titulo.current;
      titulo.current = "";
    }
  }, [nuevos]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [mensajes, abierto]);

  return (
    <>
      <aside
        aria-label="Chat de la obra"
        className={cx(
          "fixed inset-y-0 right-0 z-30 w-full max-w-sm xl:sticky xl:top-0 xl:z-auto xl:flex xl:h-dvh xl:w-80 xl:shrink-0 xl:py-2 xl:pr-2",
          abierto ? "flex" : "hidden",
        )}
      >
        <div className="flex min-h-0 w-full flex-col bg-superficie shadow-flota xl:rounded-grande xl:border xl:border-borde xl:shadow-none">
          <header className="flex items-start justify-between gap-2 border-b border-borde py-3 pr-2 pl-4">
            <div className="min-w-0">
              <h2 className="text-15 font-medium">Chat de la obra</h2>
              <p className="text-13 text-texto-suave">
                {esContratista ? "Lo que te avisó el agente." : "Lo que el agente avisó a tu empresa y a tus contratistas."} Solo
                lectura.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar el chat"
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-texto-suave hover:bg-hundido xl:hidden"
            >
              <X size={20} strokeWidth={1.75} aria-hidden />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite">
            {mensajes.length === 0 ? (
              <p className="px-1 py-6 text-center text-15 text-texto-suave">Todavía no hay mensajes.</p>
            ) : (
              <ul className="space-y-2.5">
                {mensajes.map((mensaje) => (
                  <li
                    key={mensaje.id}
                    className={cx(
                      "rounded-bloque px-3 py-2.5",
                      mensaje.tipo === "escalamiento" ? "bg-ojo-suave" : mensaje.esParaMi ? "bg-primario-suave" : "bg-hundido",
                    )}
                  >
                    <p className="text-13 text-texto-tenue">
                      {TIPO[mensaje.tipo]} para {mensaje.esParaMi ? "tu empresa" : mensaje.para}, {momentoCorto(new Date(mensaje.creadoEn))}
                    </p>
                    <p className="mt-0.5 text-15 font-medium">{mensaje.asunto}</p>
                    <p className="mt-0.5 whitespace-pre-line text-15 text-texto-suave [overflow-wrap:anywhere]">{mensaje.texto}</p>
                    <p className="mt-1 text-13 text-texto-tenue">{mensaje.obra}</p>
                  </li>
                ))}
              </ul>
            )}
            <div ref={fin} />
          </div>

          <footer className="border-t border-borde px-4 py-2.5 text-13">
            <Link href="/alertas" className={enlace} onClick={() => setAbierto(false)}>
              {esContratista ? "Ver mis avisos y marcarlos como leídos" : "Ver las alertas y marcarlas como leídas"}
            </Link>
          </footer>
        </div>
      </aside>

      {!abierto && (
        <button
          type="button"
          onClick={() => {
            setAbierto(true);
            setNuevos(0);
          }}
          className={cx(boton("principal"), "fixed right-4 bottom-4 z-20 shadow-flota xl:hidden")}
        >
          <MessageSquare size={18} strokeWidth={1.75} aria-hidden />
          Chat de la obra
          {nuevos > 0 && <span className="rounded-full bg-sobre-primario px-1.5 text-13 text-primario tabular-nums">{nuevos}</span>}
        </button>
      )}
    </>
  );
}
