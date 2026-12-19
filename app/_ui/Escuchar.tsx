"use client";

import { LoaderCircle, Square, Volume2 } from "lucide-react";
import { useEffect, useReducer } from "react";
import { cx } from "./estilos";

// Un solo reproductor para todo el chat: si suena una respuesta y se aprieta otra, la primera se
// detiene. Suena solo cuando alguien aprieta, nunca solo.
let reproductor: HTMLAudioElement | null = null;
let sonando: { id: string; estado: "cargando" | "sonando" | "fallo" } | null = null;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

function detener() {
  reproductor?.pause();
  sonando = null;
  avisar();
}

function escuchar(id: string) {
  if (!reproductor) {
    reproductor = new Audio();
    reproductor.preload = "auto";
    reproductor.addEventListener("playing", () => {
      if (sonando) sonando = { ...sonando, estado: "sonando" };
      avisar();
    });
    reproductor.addEventListener("ended", detener);
    reproductor.addEventListener("error", () => {
      if (sonando) sonando = { ...sonando, estado: "fallo" };
      avisar();
    });
  }
  reproductor.pause();
  sonando = { id, estado: "cargando" };
  // La misma dirección para el mismo mensaje: el navegador y el servidor guardan lo ya generado.
  reproductor.src = `/api/chat/voz/${encodeURIComponent(id)}`;
  reproductor.play().catch(() => {
    if (sonando?.id === id) sonando = { id, estado: "fallo" };
    avisar();
  });
  avisar();
}

/** El botón para oír en voz alta una respuesta del agente, y para detenerla. */
export function Escuchar({ id }: { id: string }) {
  const [, refrescar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    oyentes.add(refrescar);
    return () => {
      oyentes.delete(refrescar);
    };
  }, []);
  const estado = sonando?.id === id ? sonando.estado : null;
  const activo = estado === "cargando" || estado === "sonando";
  return (
    <button
      type="button"
      onClick={() => (activo ? detener() : escuchar(id))}
      aria-pressed={activo}
      className={cx(
        "mt-1.5 -ml-1.5 inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-13 font-medium hover:bg-borde xl:h-8",
        activo ? "text-primario" : "text-texto-suave",
      )}
    >
      {estado === "cargando" ? (
        <LoaderCircle size={15} strokeWidth={1.75} aria-hidden className="motion-safe:animate-spin" />
      ) : estado === "sonando" ? (
        <Square size={13} strokeWidth={2} aria-hidden className="fill-current" />
      ) : (
        <Volume2 size={15} strokeWidth={1.75} aria-hidden />
      )}
      {activo ? "Detener" : estado === "fallo" ? "No se pudo leer. Probar de nuevo" : "Escuchar"}
    </button>
  );
}
