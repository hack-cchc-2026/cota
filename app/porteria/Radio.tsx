"use client";

import { Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { RECIBIDO } from "@/lib/porteria/frases";
import { claveDeAudio } from "@/lib/porteria/guion";
import type { FilaDePorteria, RespuestaDePorteria } from "@/lib/porteria";
import type { Comunicado } from "@/lib/porteria/comunicados";
import { cx } from "@/app/_ui/estilos";
import { preguntarDicho, preguntarEscrito } from "./acciones";
import {
  ajustarRadio,
  callar,
  despertarAudio,
  estatica,
  formatoDeGrabacion,
  hablarConElNavegador,
  pitido,
  prepararVoz,
  sonarComoRadio,
  sonarEnVivo,
} from "./sonido";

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

const vibrar = (patron: number | number[]) => {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(patron);
};

const horaDeChile = () =>
  new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());

export function Radio({
  obraId,
  obraNombre,
  canal,
  vozDelServidor,
  demo,
  intensidad,
  registroInicial,
  children,
}: {
  obraId: string;
  obraNombre: string;
  /** El número de la obra en la lista del portero, como canal de la radio. */
  canal: number;
  /** Cuánto suena a radio la voz, de 0 a 1, para afinarlo desde la dirección (?radio=0.3). */
  intensidad?: number;
  /** Lo que va debajo de la radio: el cambio de obra y la salida. */
  children?: React.ReactNode;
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
  // El «recibido, un momento» grabado, y lo que está sonando de él mientras control busca.
  const recibido = useRef<ArrayBuffer | null>(null);
  const sonandoRecibido = useRef<Promise<unknown>>(Promise.resolve());
  const [hora, setHora] = useState<string | null>(null);

  useEffect(() => {
    fetch("/porteria/guion/indice.json")
      .then((r) => (r.ok ? r.json() : {}))
      .then((datos: Record<string, string>) => {
        indice.current = datos;
        const archivo = datos[claveDeAudio(RECIBIDO)];
        if (archivo)
          void fetch(`/porteria/guion/${archivo}`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((audio) => (recibido.current = audio))
            .catch(() => {});
      })
      .catch(() => (indice.current = {}));
    return () => flujo.current?.getTracks().forEach((pista) => pista.stop());
  }, []);

  useEffect(() => {
    if (intensidad !== undefined) ajustarRadio(intensidad);
  }, [intensidad]);

  useEffect(() => {
    setHora(horaDeChile());
    const reloj = setInterval(() => setHora(horaDeChile()), 15000);
    return () => clearInterval(reloj);
  }, []);

  const decir = useCallback(
    // `voz`: de dónde sale el audio cuando no es la respuesta de una consulta.
    async (r: RespuestaDePorteria, voz?: string) => {
      const mio = ++turno.current;
      setEstado("hablando");
      vibrar(r.resultado === "autorizado" ? 80 : r.resultado === "no_encontrado" || r.resultado === "ambiguo" ? [40, 60, 40] : [120, 80, 120]);
      const antes = sonandoRecibido.current;
      sonandoRecibido.current = Promise.resolve();
      const grabado = indice.current?.[claveDeAudio(r.respuesta)];
      const delGuion = async () => {
        if (!grabado) return false;
        const audio = await fetch(`/porteria/guion/${grabado}`).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null);
        await antes;
        return audio && mio === turno.current ? sonarComoRadio(audio) : false;
      };
      // La voz se pide en vivo: empieza a sonar con el primer trozo que llega.
      const delServidor = async () => (vozDelServidor ? sonarEnVivo(voz ?? `/porteria/voz/${r.id}`, antes) : false);
      const sono = demo ? (await delGuion()) || (await delServidor()) : (await delServidor()) || (await delGuion());
      if (!sono && mio === turno.current) await hablarConElNavegador(r.respuesta);
      if (mio === turno.current) setEstado("listo");
    },
    [demo, vozDelServidor],
  );

  // Lo que control dice sin que le pregunten: se suspendió o se levantó el ingreso de alguien.
  // Se pide cada pocos segundos y suena apenas la radio está en espera, sin cortar una consulta.
  const estadoActual = useRef(estado);
  estadoActual.current = estado;
  useEffect(() => {
    const clave = `porteria:comunicados-desde:${obraId}`;
    let desde = Number(localStorage.getItem(clave)) || Date.now();
    const pendientes: Comunicado[] = [];
    let pidiendo = false;
    const revisar = async () => {
      if (!pidiendo && document.visibilityState === "visible") {
        pidiendo = true;
        try {
          const r = await fetch(`/porteria/comunicados?obra=${encodeURIComponent(obraId)}&desde=${desde}`, { cache: "no-store" });
          if (r.ok) {
            const datos = (await r.json()) as { ahora: number; comunicados: Comunicado[] };
            pendientes.push(...datos.comunicados);
            desde = datos.ahora;
            localStorage.setItem(clave, String(desde));
          }
        } catch {
          // Sin conexión: se vuelve a intentar en la próxima vuelta.
        } finally {
          pidiendo = false;
        }
      }
      if (estadoActual.current !== "listo") return;
      const c = pendientes.shift();
      if (!c) return;
      const r: RespuestaDePorteria = {
        id: c.id,
        resultado: c.tipo === "suspendido" ? "no_autorizado" : "autorizado",
        respuesta: c.texto,
        titulo: c.nombre,
        motivo: c.motivo,
        hora: c.hora,
      };
      setOido(null);
      setAviso(null);
      setRespuesta(r);
      void pitido();
      await decir(r, `/porteria/voz/comunicado/${encodeURIComponent(c.id)}`);
    };
    void revisar();
    const reloj = setInterval(() => void revisar(), 5000);
    const alVolver = () => void revisar();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [obraId, decir]);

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
    prepararVoz();
    window.speechSynthesis?.cancel();
    vibrar(30);
    estatica(0.06, 0.12);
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
    vibrar([15, 40, 15]);
    // Pitido de fin de transmisión y, de inmediato, «recibido, un momento» mientras control busca.
    sonandoRecibido.current = pitido().then(() =>
      !corto && recibido.current ? sonarComoRadio(recibido.current, false) : false,
    );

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

  const veredicto = respuesta
    ? respuesta.resultado === "autorizado"
      ? "verde"
      : respuesta.resultado === "no_autorizado" || respuesta.resultado === "no_registrado"
        ? "rojo"
        : "ambar"
    : null;
  // Mientras el portero vuelve a preguntar, la radio vuelve a su color.
  const tinte = estado === "escuchando" || estado === "consultando" ? null : veredicto;
  const cuerpo = tinte === "verde" ? "#1d8a3f" : tinte === "rojo" ? "#c4271c" : tinte === "ambar" ? "#d6980a" : "#30353a";
  const pantallaDe = tinte === "verde" ? "#c9f2c4" : tinte === "rojo" ? "#ffd2cb" : tinte === "ambar" ? "#fbe7a8" : "#b9c4a7";
  const linea =
    estado === "escuchando" ? "TRANSMITIENDO" : estado === "consultando" || estado === "hablando" ? "RECIBIENDO" : "EN ESPERA";
  const luz = estado === "escuchando" ? "#ff3b2f" : estado === "listo" ? "#39e36b" : "#ffb400";
  const veredictoDicho = respuesta
    ? respuesta.resultado === "autorizado"
      ? "PASA"
      : respuesta.resultado === "no_autorizado" || respuesta.resultado === "no_registrado"
        ? "NO PASA"
        : "PEDIR RUT"
    : null;

  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col gap-8 px-4 pt-3 pb-12">
      {/* La radio */}
      <div className="relative pt-14">
        {/* Antena y perilla */}
        <div
          aria-hidden
          className="absolute top-0 left-[18%] h-20 w-8 rounded-t-[14px] bg-[#1c1f22]"
          style={{ backgroundImage: "repeating-linear-gradient(180deg, transparent 0 7px, rgba(255,255,255,.06) 7px 9px)" }}
        />
        <div
          aria-hidden
          className="absolute top-5 right-[16%] h-12 w-14 rounded-t-[10px] bg-[#1c1f22]"
          style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 5px, rgba(255,255,255,.09) 5px 7px)" }}
        />
        <div
          className="relative rounded-[36px] p-4 pb-5 shadow-[inset_0_2px_0_rgba(255,255,255,.18),inset_0_-6px_0_rgba(0,0,0,.25),0_24px_50px_-20px_rgba(0,0,0,.8)] motion-safe:transition-colors motion-safe:duration-300"
          style={{ backgroundColor: cuerpo }}
        >
          {/* Luz y parlante */}
          <div className="flex items-center gap-3 px-1">
            <span
              aria-hidden
              className={cx("size-3.5 rounded-full", estado !== "listo" && "motion-safe:animate-pulse")}
              style={{ backgroundColor: luz, boxShadow: `0 0 10px ${luz}` }}
            />
            <div
              aria-hidden
              className="h-16 flex-1 rounded-[18px] bg-black/35"
              style={{
                backgroundImage: "radial-gradient(circle, rgba(0,0,0,.75) 2.2px, transparent 2.6px)",
                backgroundSize: "11px 11px",
                backgroundPosition: "center",
              }}
            />
          </div>

          {/* Pantalla */}
          <section
            aria-live="polite"
            className="mt-4 rounded-[16px] p-1.5 shadow-[inset_0_3px_6px_rgba(0,0,0,.45)]"
            style={{ backgroundColor: "#15181a" }}
          >
            <div
              className="min-h-52 rounded-[11px] px-3.5 py-3 text-[#16200f] motion-safe:transition-colors motion-safe:duration-300"
              style={{ backgroundColor: pantallaDe, fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace" }}
            >
              <div className="flex items-baseline justify-between gap-2 text-[14px] font-semibold tabular-nums">
                <span>CH {String(canal).padStart(2, "0")}</span>
                <span className="min-w-0 truncate">{obraNombre.toUpperCase()}</span>
                <span>{hora ?? "--:--"}</span>
              </div>
              <p className="mt-1 border-b border-current/25 pb-1.5 text-[13px] font-bold tracking-[0.12em]">{linea}</p>

              {respuesta && estado !== "escuchando" ? (
                <div className="mt-2.5">
                  <p className="text-[40px] leading-none font-black tracking-tight">{veredictoDicho}</p>
                  <p className="mt-2 font-sans text-[22px] leading-tight font-semibold text-balance">{respuesta.titulo}</p>
                  <p className="mt-1 font-sans text-[17px] leading-snug">{respuesta.motivo}</p>
                </div>
              ) : estado === "escuchando" ? (
                <p className="mt-3 font-sans text-[22px] leading-snug font-semibold">{oido ? `«${oido}»` : "Habla ahora…"}</p>
              ) : (
                <p className="mt-3 font-sans text-[18px] leading-snug">
                  Mantén apretado y pregunta: «Portería a control, ¿puede entrar Sergio Valdés, de Pinturas Soto?»
                </p>
              )}
              {oido && estado !== "escuchando" && <p className="mt-2 font-sans text-[15px] opacity-75">Se escuchó: «{oido}»</p>}
              {aviso && <p className="mt-2 font-sans text-[16px] font-semibold">{aviso}</p>}
            </div>
          </section>

          {/* Botón de hablar */}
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
              "mt-5 flex h-40 w-full touch-none flex-col items-center justify-center gap-1 rounded-[28px] bg-[#1b1e21] text-white select-none [-webkit-touch-callout:none] [-webkit-user-select:none] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white disabled:opacity-70 motion-safe:transition-[translate,box-shadow] motion-safe:duration-75",
              estado === "escuchando"
                ? "translate-y-1.5 shadow-[inset_0_6px_14px_rgba(0,0,0,.7),0_0_0_3px_#ff3b2f]"
                : "shadow-[0_7px_0_#0b0c0d,inset_0_2px_0_rgba(255,255,255,.08)]",
            )}
            style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent 0 9px, rgba(255,255,255,.035) 9px 11px)" }}
          >
            <span className="text-[26px] font-bold">
              {estado === "escuchando" ? "Hablando…" : estado === "consultando" ? "Control busca…" : "Mantén para hablar"}
            </span>
            <span className="text-[15px] text-white/60">
              {estado === "escuchando" ? "Suelta al terminar" : estado === "hablando" ? "Aprieta para cortar y preguntar" : "Habla y suelta al terminar"}
            </span>
          </button>
        </div>
      </div>

      {/* Lo que va fuera de la radio */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const texto = escrito.trim();
          if (!texto || estado === "consultando" || estado === "escuchando") return;
          turno.current++;
          callar();
          despertarAudio();
          prepararVoz();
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
          className="h-14 min-w-0 flex-1 rounded-2xl border border-white/20 bg-[#25292d] px-4 text-[18px] text-white placeholder:text-white/45 focus-visible:border-white/70 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={estado === "consultando" || estado === "escuchando" || !escrito.trim()}
          aria-label="Consultar"
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white text-black focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40"
        >
          <Send size={22} aria-hidden />
        </button>
      </form>

      <section>
        <h2 className="text-[17px] font-semibold">Hoy en portería</h2>
        {registro.length === 0 ? (
          <p className="mt-2 text-[16px] text-white/55">Nadie ha preguntado todavía.</p>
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
      {children}
    </div>
  );
}
