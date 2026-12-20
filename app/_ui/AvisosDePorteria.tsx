"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Novedad } from "@/lib/porteria/novedades";
import { boton, cx, enlace } from "./estilos";

const CADA_MS = 5000;
const MAX_A_LA_VISTA = 3;
const CURSOR = "porteria:novedades-desde";

/** Dos tonos cortos, como un timbre. Si el navegador todavía no deja sonar, se queda callado. */
function timbre(bueno: boolean) {
  try {
    const Clase = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Clase) return;
    const ctx = new Clase();
    const ahora = ctx.currentTime;
    (bueno ? [660, 990] : [880, 660]).forEach((frecuencia, i) => {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.frequency.value = frecuencia;
      const inicio = ahora + i * 0.16;
      vol.gain.setValueAtTime(0, inicio);
      vol.gain.linearRampToValueAtTime(0.12, inicio + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.001, inicio + 0.15);
      osc.connect(vol).connect(ctx.destination);
      osc.start(inicio);
      osc.stop(inicio + 0.16);
    });
    setTimeout(() => void ctx.close(), 600);
  } catch {}
}

/**
 * Lo que pasa en la portería salta arriba de cualquier pantalla, sin recargar: quién no pudo
 * entrar y quién ya entró. Solo le llega a quien tiene que moverse; el servidor decide qué ve cada uno.
 */
export function AvisosDePorteria() {
  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const router = useRouter();
  const vistas = useRef(new Set<string>());

  useEffect(() => {
    let vivo = true;
    let desde = Number(localStorage.getItem(CURSOR)) || Date.now();
    const mirar = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch(`/porteria/novedades?desde=${desde}`, { cache: "no-store" });
        if (!r.ok || !vivo) return;
        const { ahora, novedades: llegadas } = (await r.json()) as { ahora: number; novedades: Novedad[] };
        const nuevas = llegadas.filter((n) => !vistas.current.has(n.id));
        nuevas.forEach((n) => vistas.current.add(n.id));
        const ultima = llegadas.at(-1);
        desde = ultima ? new Date(ultima.creadaEn).getTime() : Math.max(desde, ahora - 60_000);
        localStorage.setItem(CURSOR, String(desde));
        if (nuevas.length === 0) return;
        setNovedades((antes) => [...nuevas.reverse(), ...antes].slice(0, MAX_A_LA_VISTA));
        timbre(nuevas.every((n) => n.tipo === "entro"));
        // Que el contador de Avisos y la pantalla de abajo también se pongan al día.
        router.refresh();
      } catch {}
    };
    void mirar();
    const reloj = setInterval(mirar, CADA_MS);
    document.addEventListener("visibilitychange", mirar);
    return () => {
      vivo = false;
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", mirar);
    };
  }, [router]);

  const cerrar = (id: string) => setNovedades((antes) => antes.filter((n) => n.id !== id));

  // En el teléfono va bajo la barra del menú. En pantalla grande va abajo al centro, para no tapar
  // el título ni los botones de arriba, y sobre el botón del chat mientras ese botón existe. Queda
  // encima del chat abierto (z-30), que bajo xl se pone sobre la página, pero bajo los diálogos y
  // el menú abierto (z-40). Lo rojo no se va solo: se cierra.
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-[35] flex flex-col items-center gap-2 px-3 md:top-auto md:bottom-20 xl:bottom-4"
    >
      {novedades.map((n) => (
        <div
          key={n.id}
          className="pointer-events-auto relative flex w-full max-w-md gap-2 overflow-hidden rounded-fila border border-borde bg-superficie py-3 pr-2 pl-5 shadow-flota"
        >
          <span aria-hidden className={cx("absolute inset-y-0 left-0 w-[3px]", n.tipo === "entro" ? "bg-bien" : "bg-mal")} />
          <div className="min-w-0 flex-1">
            <p className="text-15 font-medium leading-snug text-texto text-pretty">{n.titulo}</p>
            <p className="mt-0.5 text-13 text-texto-suave">{n.detalle}</p>
            <Link href={n.enlace} onClick={() => cerrar(n.id)} className={cx(enlace, "mt-1.5 inline-block text-15")}>
              {n.accion}
            </Link>
          </div>
          <button type="button" onClick={() => cerrar(n.id)} aria-label="Cerrar" className={cx(boton("fantasma", "chico"), "size-8 px-0")}>
            <X size={16} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
