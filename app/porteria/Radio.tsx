"use client";

import { Mic, Radio as IconoRadio, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { claveDeAudio } from "@/lib/porteria/guion";
import type { FilaDePorteria, RespuestaDePorteria } from "@/lib/porteria";
import { cx } from "@/app/_ui/estilos";
import { preguntarDicho, preguntarEscrito } from "./acciones";
import { callar, despertarAudio, formatoDeGrabacion, hablarConElNavegador, pitido, sonarComoRadio } from "./sonido";

type Estado = "listo" | "escuchando" | "consultando" | "hablando";

type Reconocedor = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

const reconocedorDelNavegador = (): (new () => Reconocedor) | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Reconocedor; webkitSpeechRecognition?: new () => Reconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const MIN_GRABACION_MS = 500;

export function Radio({
  obraId,
  vozDelServidor,
  demo,
  registroInicial,
}: {
  obraId: string;
  /** Si el servidor tiene la clave de ElevenLabs. Sin ella, escucha y habla el navegador. */
  vozDelServidor: boolean;
  /** Modo de demostración: la voz sale de los audios grabados del guion, sin internet. */
  demo: boolean;
  registroInicial: FilaDePorteria[];
}) {
  const [estado, setEstado] = useState<Estado>("listo");
  const [respuesta, setRespuesta] = useState<RespuestaDePorteria | null>(null);
  const [oido, setOido] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [registro, setRegistro] = useState(registroInicial);
  const [escrito, setEscrito] = useState("");
  const [, transicion] = useTransition();

  const flujo = useRef<MediaStream | null>(null);
  const grabadora = useRef<MediaRecorder | null>(null);
  const trozos = useRef<Blob[]>([]);
  const inicio = useRef(0);
  const reconocedor = useRef<Reconocedor | null>(null);
  const dichoDelNavegador = useRef("");
  const indice = useRef<Record<string, string> | null>(null);
  // Cada respuesta que suena tiene su turno: si el portero la corta, la vieja no pisa el estado nuevo.
  const turno = useRef(0);

  useEffect(() => {
    fetch("/porteria/guion/indice.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((datos: Record<string, string>) => (indice.current = datos))
      .catch(() => (indice.current = {}));
    return () => flujo.current?.getTracks().forEach((pista) => pista.stop());
  }, []);

  const decir = useCallback(
    async (r: RespuestaDePorteria) => {
      const mio = ++turno.current;
      setEstado("hablando");
      const grabado = indice.current?.[claveDeAudio(r.respuesta)];
      const delGuion = async () => {
        if (!grabado) return false;
        const audio = await fetch(`/porteria/guion/${grabado}`).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null);
        return audio ? sonarComoRadio(audio) : false;
      };
      const delServidor = async () => {
        if (!vozDelServidor) return false;
        const audio = await fetch(`/porteria/voz/${r.id}`).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null);
        return audio ? sonarComoRadio(audio) : false;
      };
      const sono = demo ? (await delGuion()) || (await delServidor()) : (await delServidor()) || (await delGuion());
      if (!sono && mio === turno.current) await hablarConElNavegador(r.respuesta);
      if (mio === turno.current) setEstado("listo");
    },
    [demo, vozDelServidor],
  );

  const recibir = useCallback(
    async (r: RespuestaDePorteria | null, nuevoRegistro: FilaDePorteria[]) => {
      setRegistro(nuevoRegistro);
      if (!r) {
        setEstado("listo");
        setAviso("No se pudo consultar. Inténtalo de nuevo.");
        return;
      }
      setRespuesta(r);
      await decir(r);
    },
    [decir],
  );

  const preguntarTexto = useCallback(
    (texto: string, via: "voz" | "escrito") => {
      setEstado("consultando");
      transicion(async () => {
        try {
          const { respuesta: r, registro: nuevo } = await (via === "voz" ? preguntarDicho : preguntarEscrito)(obraId, texto);
          await recibir(r, nuevo);
        } catch {
          setEstado("listo");
          setAviso("No hay conexión con control. Inténtalo de nuevo.");
        }
      });
    },
    [obraId, recibir],
  );

  const enviarAudio = useCallback(
    async (audio: Blob) => {
      setEstado("consultando");
      const datos = new FormData();
      datos.append("audio", audio);
      datos.append("obra", obraId);
      try {
        const pedido = await fetch("/porteria/escuchar", { method: "POST", body: datos });
        if (!pedido.ok) {
          setEstado("listo");
          setAviso("No se escuchó bien. Escribe el nombre o el RUT abajo.");
          return;
        }
        const { texto, respuesta: r, registro: nuevo } = (await pedido.json()) as {
          texto: string;
          respuesta: RespuestaDePorteria | null;
          registro: FilaDePorteria[];
        };
        setOido(texto || null);
        if (!texto) {
          setEstado("listo");
          setAviso("No se escuchó nada. Mantén apretado mientras hablas.");
          return;
        }
        await recibir(r, nuevo);
      } catch {
        setEstado("listo");
        setAviso("No hay conexión con control. Escribe el nombre o el RUT abajo.");
      }
    },
    [obraId, recibir],
  );

  const apretar = useCallback(async () => {
    if (estado !== "listo" && estado !== "hablando") return;
    // Apretar mientras control responde corta la respuesta: el portero no tiene que esperar.
    turno.current++;
    callar();
    despertarAudio();
    window.speechSynthesis?.cancel();
    setAviso(null);
    setOido(null);
    inicio.current = Date.now();

    const Reconocer = reconocedorDelNavegador();
    const usarServidor = vozDelServidor && !!formatoDeGrabacion() && !!navigator.mediaDevices?.getUserMedia;
    if (!usarServidor) {
      if (!Reconocer) {
        setAviso("Este teléfono no puede escuchar. Escribe el nombre o el RUT abajo.");
        return;
      }
      dichoDelNavegador.current = "";
      const r = new Reconocer();
      r.lang = "es-CL";
      r.interimResults = true;
      r.continuous = true;
      r.onresult = (e) => {
        dichoDelNavegador.current = Array.from(e.results, (resultado) => resultado[0]?.transcript ?? "").join(" ");
        setOido(dichoDelNavegador.current);
      };
      r.onerror = () => {};
      reconocedor.current = r;
      r.start();
      setEstado("escuchando");
      return;
    }

    try {
      flujo.current ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setAviso("Sin permiso para el micrófono. Escribe el nombre o el RUT abajo.");
      return;
    }
    const formato = formatoDeGrabacion();
    const g = new MediaRecorder(flujo.current, formato ? { mimeType: formato } : undefined);
    trozos.current = [];
    g.ondataavailable = (e) => e.data.size > 0 && trozos.current.push(e.data);
    grabadora.current = g;
    g.start();
    setEstado("escuchando");
  }, [estado, vozDelServidor]);

  const soltar = useCallback(async () => {
    if (estado !== "escuchando") return;
    const corto = Date.now() - inicio.current < MIN_GRABACION_MS;
    void pitido();

    if (reconocedor.current) {
      const r = reconocedor.current;
      reconocedor.current = null;
      await new Promise<void>((listo) => {
        r.onend = () => listo();
        r.stop();
        setTimeout(listo, 1500);
      });
      const dicho = dichoDelNavegador.current.trim();
      if (!dicho) {
        setEstado("listo");
        setAviso("No se escuchó nada. Mantén apretado mientras hablas.");
        return;
      }
      preguntarTexto(dicho, "voz");
      return;
    }

    const g = grabadora.current;
    grabadora.current = null;
    if (!g) return setEstado("listo");
    const listo = new Promise<void>((fin) => (g.onstop = () => fin()));
    g.stop();
    await listo;
    if (corto) {
      setEstado("listo");
      setAviso("Mantén apretado el botón mientras hablas, y suelta al terminar.");
      return;
    }
    await enviarAudio(new Blob(trozos.current, { type: g.mimeType || "audio/webm" }));
  }, [estado, enviarAudio, preguntarTexto]);

  const tono =
    respuesta?.resultado === "autorizado"
      ? "bg-emerald-600"
      : respuesta?.resultado === "no_autorizado" || respuesta?.resultado === "no_registrado"
        ? "bg-red-600"
        : "bg-amber-500 text-black";

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-5 pb-10">
      <section aria-live="polite" className="min-h-36">
        {respuesta ? (
          <div className={cx("rounded-3xl px-5 py-5", tono)}>
            <p className="text-[13px] font-semibold tracking-wide uppercase opacity-80">
              {respuesta.resultado === "autorizado"
                ? "Autorizado"
                : respuesta.resultado === "no_autorizado"
                  ? "No autorizado"
                  : respuesta.resultado === "no_registrado"
                    ? "No registrado"
                    : "Falta saber quién es"}
              {" · "}
              {respuesta.hora}
            </p>
            <p className="mt-1 text-[30px] leading-tight font-semibold text-balance">{respuesta.titulo}</p>
            <p className="mt-2 text-[18px] leading-snug">{respuesta.motivo}</p>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/15 px-5 py-5 text-white/70">
            <p className="text-[18px] leading-snug">
              Mantén apretado el botón y pregunta: «Portería a control, ¿puede entrar Sergio Valdés, de Pinturas Soto?»
            </p>
          </div>
        )}
        {oido && <p className="mt-3 text-[15px] text-white/60">Se escuchó: «{oido}»</p>}
        {aviso && <p className="mt-3 text-[16px] text-amber-300">{aviso}</p>}
      </section>

      <div className="flex justify-center py-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            void apretar();
          }}
          onPointerUp={() => void soltar()}
          onPointerCancel={() => void soltar()}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !e.repeat) {
              e.preventDefault();
              void apretar();
            }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") void soltar();
          }}
          onContextMenu={(e) => e.preventDefault()}
          disabled={estado === "consultando"}
          aria-label="Mantén para hablar"
          className={cx(
            "flex size-60 touch-none flex-col items-center justify-center gap-3 rounded-full border-4 text-[20px] font-semibold select-none [-webkit-touch-callout:none] [-webkit-user-select:none] transition-[background-color,scale,border-color] duration-150",
            estado === "escuchando"
              ? "scale-95 border-red-300 bg-red-600 text-white"
              : "border-white/20 bg-neutral-800 text-white active:scale-95 disabled:opacity-60",
          )}
        >
          {estado === "escuchando" ? <Mic size={56} aria-hidden /> : <IconoRadio size={56} aria-hidden />}
          <span>
            {estado === "escuchando"
              ? "Escuchando…"
              : estado === "consultando"
                ? "Consultando…"
                : estado === "hablando"
                  ? "Control responde…"
                  : "Mantén para hablar"}
          </span>
          {estado === "hablando" && <span className="-mt-2 text-[14px] font-normal text-white/60">Mantén para hablar</span>}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const texto = escrito.trim();
          if (!texto || estado === "consultando" || estado === "escuchando") return;
          turno.current++;
          callar();
          despertarAudio();
          setAviso(null);
          setOido(null);
          setEscrito("");
          preguntarTexto(texto, "escrito");
        }}
        className="flex gap-2"
      >
        <label className="sr-only" htmlFor="porteria-escrito">
          Nombre o RUT
        </label>
        <input
          id="porteria-escrito"
          value={escrito}
          onChange={(e) => setEscrito(e.target.value)}
          placeholder="Nombre o RUT, si hay ruido"
          autoComplete="off"
          enterKeyHint="send"
          className="h-14 min-w-0 flex-1 rounded-2xl border border-white/20 bg-neutral-900 px-4 text-[18px] text-white placeholder:text-white/40 focus-visible:border-white/60 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={estado === "consultando" || estado === "escuchando" || !escrito.trim()}
          aria-label="Consultar"
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-black disabled:opacity-40"
        >
          <Send size={22} aria-hidden />
        </button>
      </form>

      <section>
        <h2 className="text-[13px] font-semibold tracking-wide text-white/60 uppercase">Hoy en portería</h2>
        {registro.length === 0 ? (
          <p className="mt-2 text-[16px] text-white/50">Todavía nadie.</p>
        ) : (
          <ul className="mt-2 divide-y divide-white/10">
            {registro.map((fila) => (
              <li key={fila.id} className="flex items-baseline gap-3 py-2.5">
                <span className="w-12 shrink-0 text-[15px] text-white/60 tabular-nums">{fila.hora}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[17px]">{fila.nombre}</span>
                  {fila.resultado !== "autorizado" && <span className="block text-[14px] text-white/55">{fila.motivo}</span>}
                </span>
                <span
                  className={cx(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold",
                    fila.resultado === "autorizado"
                      ? "bg-emerald-600/25 text-emerald-300"
                      : fila.resultado === "no_autorizado" || fila.resultado === "no_registrado"
                        ? "bg-red-600/25 text-red-300"
                        : "bg-amber-500/20 text-amber-300",
                  )}
                >
                  {fila.resultado === "autorizado" ? (fila.entro ? "Entró" : "Ya estaba") : fila.resultado === "no_autorizado" || fila.resultado === "no_registrado" ? "No entró" : "Pedir RUT"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
