"use client";

import { LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatoDeGrabacion } from "@/app/porteria/sonido";
import { boton, cx } from "./estilos";

type Estado = "listo" | "grabando" | "transcribiendo";

// El reconocimiento del navegador escribe mientras se habla. Donde no existe o falla, se graba y
// se transcribe con ElevenLabs al terminar.
type Reconocedor = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
const reconocedorDelNavegador = (): (new () => Reconocedor) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
// Si el del navegador falló una vez por algo que no es el permiso, se usa ElevenLabs desde ahí.
let navegadorNoSirve = false;

// Mantener apretado y soltar, o tocar una vez para empezar y otra para terminar.
const MANTENIDO_MS = 400;
const MAX_GRABACION_MS = 60_000;
const MIN_GRABACION_MS = 500;

/**
 * Dictar en vez de escribir: el texto aparece en el campo mientras se habla (o al terminar, donde
 * el navegador no reconoce la voz) para que la persona lo revise y lo envíe ella. Nunca envía solo.
 */
export function Dictar({
  alEmpezar,
  alDictar,
  alEscuchar,
  alEnter,
  deshabilitado,
}: {
  /** Antes de dictar: el campo guarda lo que ya tenía escrito. */
  alEmpezar: () => void;
  /** Lo dictado hasta ahora: lo ya seguro y lo que todavía puede cambiar mientras se habla. */
  alDictar: (seguro: string, provisional: string) => void;
  /** Empieza o termina el dictado en vivo, para que el campo lo muestre. */
  alEscuchar?: (escuchando: boolean) => void;
  /** Enter mientras se dicta en vivo: termina el dictado para enviar lo dicho. */
  alEnter?: () => void;
  deshabilitado?: boolean;
}) {
  const [estado, setEstado] = useState<Estado>("listo");
  const [aviso, setAviso] = useState<string | null>(null);
  const grabadora = useRef<MediaRecorder | null>(null);
  const flujo = useRef<MediaStream | null>(null);
  const trozos = useRef<Blob[]>([]);
  const inicio = useRef(0);
  const tope = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconocedor = useRef<Reconocedor | null>(null);

  const soltarMicrofono = () => {
    flujo.current?.getTracks().forEach((pista) => pista.stop());
    flujo.current = null;
    if (tope.current) clearTimeout(tope.current);
  };
  useEffect(
    () => () => {
      soltarMicrofono();
      reconocedor.current?.stop();
    },
    [],
  );

  // Mientras se dicta, el campo de escribir no tiene el foco: Enter termina y envía, Escape solo termina.
  const grabando = estado === "grabando";
  useEffect(() => {
    if (!grabando) return;
    const teclas = (e: KeyboardEvent) => {
      if (!reconocedor.current) return;
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        alEnter?.();
        terminar();
      } else if (e.key === "Escape") terminar();
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  });

  function empezar() {
    setAviso(null);
    const Navegador = navegadorNoSirve ? null : reconocedorDelNavegador();
    if (Navegador) enVivo(Navegador);
    else void grabar();
  }

  function enVivo(Navegador: new () => Reconocedor) {
    const r = new Navegador();
    r.lang = "es-CL";
    r.interimResults = true;
    r.continuous = true;
    let dijo = false;
    let fallo = false;
    const juntar = (partes: string[]) => partes.join(" ").replace(/\s+/g, " ").trim();
    r.onresult = (e) => {
      const resultados = Array.from(e.results);
      const seguro = juntar(resultados.filter((x) => x.isFinal).map((x) => x[0]?.transcript ?? ""));
      const provisional = juntar(resultados.filter((x) => !x.isFinal).map((x) => x[0]?.transcript ?? ""));
      dijo = dijo || seguro.length + provisional.length > 0;
      alDictar(seguro, provisional);
    };
    r.onerror = (e) => {
      fallo = true;
      if (e.error === "not-allowed") setAviso("Sin permiso para el micrófono. Puedes escribir el mensaje.");
      else if (e.error === "no-speech") setAviso("No se escuchó nada. Inténtalo de nuevo.");
      else if (e.error !== "aborted") {
        navegadorNoSirve = true;
        console.warn("Dictado en vivo:", e.error);
        setAviso(`El dictado en vivo no funcionó aquí (${e.error}). Toca el micrófono de nuevo: se transcribe al terminar.`);
      }
    };
    r.onend = () => {
      reconocedor.current = null;
      alEscuchar?.(false);
      if (tope.current) clearTimeout(tope.current);
      setEstado("listo");
      if (!dijo && !fallo) setAviso("No se escuchó nada. Inténtalo de nuevo.");
    };
    reconocedor.current = r;
    inicio.current = Date.now();
    alEmpezar();
    try {
      r.start();
    } catch {
      navegadorNoSirve = true;
      void grabar();
      return;
    }
    setEstado("grabando");
    alEscuchar?.(true);
    tope.current = setTimeout(terminar, MAX_GRABACION_MS);
  }

  async function grabar() {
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
    if (reconocedor.current) {
      reconocedor.current.stop();
      return;
    }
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
      else {
        alEmpezar();
        alDictar(texto, "");
      }
    } catch {
      setAviso("Sin conexión. Escribe el mensaje.");
    } finally {
      setEstado("listo");
    }
  }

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
          else empezar();
        }}
        onPointerUp={() => {
          // Si lo mantuvo apretado, al soltar termina; si fue un toque, sigue grabando.
          const activo = grabadora.current?.state === "recording" || reconocedor.current;
          if (activo && Date.now() - inicio.current > MANTENIDO_MS) terminar();
        }}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          if (grabando && reconocedor.current && e.key === "Enter") return;
          e.preventDefault();
          if (grabando) terminar();
          else empezar();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={cx(
          boton(grabando ? "peligro" : "fantasma", "chico"),
          // Solo el micrófono, junto al campo de escribir.
          "size-9! touch-none p-0! select-none max-xl:size-11! [&_svg]:shrink-0",
          !grabando && "text-texto!",
          grabando && "bg-mal-suave",
        )}
      >
        {estado === "transcribiendo" ? (
          <LoaderCircle size={22} strokeWidth={2} aria-hidden className="motion-safe:animate-spin" />
        ) : grabando ? (
          <Square size={16} strokeWidth={2} aria-hidden className="fill-current" />
        ) : (
          <Mic size={22} strokeWidth={2} aria-hidden />
        )}
        <span className="sr-only">{estado === "transcribiendo" ? "Escribiendo…" : grabando ? "Terminar" : "Dictar"}</span>
      </button>
      <p role="status" aria-live="polite" className={cx("order-last w-full text-13", grabando ? "text-mal" : "text-texto-suave", !grabando && !aviso && "sr-only")}>
        {grabando ? (
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-full bg-mal motion-safe:animate-pulse" />
            {reconocedor.current ? "Escuchando: el texto aparece mientras hablas." : "Grabando. Suelta o toca el botón cuando acabes."}
          </span>
        ) : (
          aviso
        )}
      </p>
    </>
  );
}
