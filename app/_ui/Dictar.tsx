"use client";

import { LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatoDeGrabacion } from "@/app/porteria/sonido";
import { boton, cx } from "./estilos";

type Estado = "listo" | "grabando" | "transcribiendo";

// Mantener apretado y soltar, o tocar una vez para empezar y otra para terminar.
const MANTENIDO_MS = 400;
const MAX_GRABACION_MS = 60_000;
const MIN_GRABACION_MS = 500;

/**
 * Dictar en vez de escribir: graba, transcribe con ElevenLabs y deja el texto en el campo para
 * que la persona lo revise y lo envíe ella. Nunca envía solo.
 */
export function Dictar({ alTranscribir, deshabilitado }: { alTranscribir: (texto: string) => void; deshabilitado?: boolean }) {
  const [estado, setEstado] = useState<Estado>("listo");
  const [aviso, setAviso] = useState<string | null>(null);
  const grabadora = useRef<MediaRecorder | null>(null);
  const flujo = useRef<MediaStream | null>(null);
  const trozos = useRef<Blob[]>([]);
  const inicio = useRef(0);
  const tope = useRef<ReturnType<typeof setTimeout> | null>(null);

  const soltarMicrofono = () => {
    flujo.current?.getTracks().forEach((pista) => pista.stop());
    flujo.current = null;
    if (tope.current) clearTimeout(tope.current);
  };
  useEffect(() => soltarMicrofono, []);

  async function empezar() {
    setAviso(null);
    const formato = formatoDeGrabacion();
    if (!navigator.mediaDevices?.getUserMedia || !formato) {
      setAviso("Este navegador no puede grabar. Escribe el mensaje.");
      return;
    }
    try {
      // El permiso del micrófono se pide recién aquí, al apretar.
      flujo.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setAviso("Sin permiso para el micrófono. Puedes escribir el mensaje.");
      return;
    }
    trozos.current = [];
    const g = new MediaRecorder(flujo.current, { mimeType: formato });
    g.ondataavailable = (e) => e.data.size > 0 && trozos.current.push(e.data);
    g.onstop = () => void transcribir(new Blob(trozos.current, { type: formato }));
    grabadora.current = g;
    inicio.current = Date.now();
    g.start();
    setEstado("grabando");
    tope.current = setTimeout(terminar, MAX_GRABACION_MS);
  }

  function terminar() {
    if (grabadora.current?.state === "recording") grabadora.current.stop();
    soltarMicrofono();
  }

  async function transcribir(audio: Blob) {
    if (Date.now() - inicio.current < MIN_GRABACION_MS || audio.size === 0) {
      setEstado("listo");
      setAviso("Muy corto. Habla y luego suelta, o toca para terminar.");
      return;
    }
    setEstado("transcribiendo");
    try {
      const datos = new FormData();
      datos.append("audio", audio);
      const respuesta = await fetch("/api/chat/dictar", { method: "POST", body: datos });
      const { texto } = respuesta.ok ? ((await respuesta.json()) as { texto: string }) : { texto: null };
      if (texto === null) setAviso("No se pudo pasar a texto. Inténtalo de nuevo o escríbelo.");
      else if (!texto) setAviso("No se escuchó nada. Inténtalo de nuevo.");
      else alTranscribir(texto);
    } catch {
      setAviso("Sin conexión. Escribe el mensaje.");
    } finally {
      setEstado("listo");
    }
  }

  const grabando = estado === "grabando";
  return (
    <>
      <button
        type="button"
        disabled={deshabilitado || estado === "transcribiendo"}
        aria-label={grabando ? "Terminar de dictar" : "Dictar el mensaje"}
        aria-pressed={grabando}
        title={grabando ? "Toca para terminar" : "Mantén apretado o toca para dictar"}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          if (grabando) terminar();
          else void empezar();
        }}
        onPointerUp={() => {
          // Si lo mantuvo apretado, al soltar termina; si fue un toque, sigue grabando.
          if (grabadora.current?.state === "recording" && Date.now() - inicio.current > MANTENIDO_MS) terminar();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          if (grabando) terminar();
          else void empezar();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={cx(
          boton(grabando ? "peligro" : "secundario", "chico"),
          // Solo el micrófono, junto al campo de escribir.
          "w-8 touch-none px-0 select-none max-xl:size-11",
          grabando && "bg-mal-suave",
        )}
      >
        {estado === "transcribiendo" ? (
          <LoaderCircle size={16} strokeWidth={1.75} aria-hidden className="motion-safe:animate-spin" />
        ) : grabando ? (
          <Square size={12} strokeWidth={2} aria-hidden className="fill-current" />
        ) : (
          <Mic size={16} strokeWidth={1.75} aria-hidden />
        )}
        <span className="sr-only">{estado === "transcribiendo" ? "Escribiendo…" : grabando ? "Terminar" : "Dictar"}</span>
      </button>
      <p role="status" aria-live="polite" className={cx("order-last w-full text-13", grabando ? "text-mal" : "text-texto-suave", !grabando && !aviso && "sr-only")}>
        {grabando ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-mal motion-safe:animate-pulse" />
            Grabando. Suelta o toca «Terminar» cuando acabes.
          </span>
        ) : (
          aviso
        )}
      </p>
    </>
  );
}
