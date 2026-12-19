"use client";

import { DoorOpen, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Novedad } from "@/lib/porteria/novedades";
import { boton, cx } from "./estilos";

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

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-3 pt-3"
    >
      {novedades.map((n) => (
        <div
          key={n.id}
          className={cx(
            "pointer-events-auto flex w-full max-w-lg gap-3 rounded-grande border bg-superficie p-4 shadow-lg",
            n.tipo === "entro" ? "border-bien" : "border-mal",
          )}
        >
          <span
            className={cx(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              n.tipo === "entro" ? "bg-bien-suave text-bien" : "bg-mal-suave text-mal",
            )}
          >
            <DoorOpen size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-15 leading-snug font-medium text-texto text-pretty">{n.titulo}</p>
            <p className="mt-0.5 text-13 text-texto-suave">{n.detalle}</p>
            <Link href={n.enlace} onClick={() => cerrar(n.id)} className={cx(boton(n.tipo === "entro" ? "secundario" : "principal", "chico"), "mt-3")}>
              {n.accion}
            </Link>
          </div>
          <button type="button" onClick={() => cerrar(n.id)} aria-label="Cerrar" className={cx(boton("fantasma", "chico"), "-mt-1 -mr-1 size-8 px-0")}>
            <X size={16} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
