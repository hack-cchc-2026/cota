"use client";

import { ArrowUp, LoaderCircle, MessageSquare, Plus, ScanSearch, X, FolderUp } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { enviarMensaje, marcarCumplida, subirCarpetaAlChat } from "@/app/chat/acciones";
import type { ChatDeLaObra, ClaseDeMensaje, MensajeDelChat } from "@/lib/chat";
import type { Color } from "@/lib/semaforo";
import { Dictar } from "./Dictar";
import { CHAT } from "./chat-y-menu";
import { boton, cx, enlace } from "./estilos";
import { Accion, Plegable, ResumenDeCarpeta, RevisionesJuntas } from "./MensajeDelAgente";
import { TextoConFormato } from "./TextoConFormato";
import { momentoCorto } from "./formato";

const CLASE: Record<ClaseDeMensaje, string> = {
  aviso: "Aviso",
  recordatorio: "Recordatorio",
  escalamiento: "Para resolver",
  mensaje: "",
  respuesta: "Respuesta del agente",
  sugerencia: "Sugerencia del agente",
  solicitud: "Solicitud",
  plazo: "Plazo vencido",
  falla: "Agente",
  veredicto: "Revisión del agente",
};
const CADA_MS = 6_000;
const TANDA_MS = 30 * 60_000;
type FilaDeLaTanda = { revision: NonNullable<MensajeDelChat["revision"]>; aviso: { asunto: string | null; texto: string } | null };
const SEMAFORO_CADA_MS = 60_000;
const PUNTO: Record<Color, string> = { rojo: "bg-mal", amarillo: "bg-ojo", verde: "bg-bien" };
const RIESGO: Record<Color, number> = { rojo: 0, amarillo: 1, verde: 2 };
/** «Pinturas Soto Limitada» cabe en una pestaña como «Pinturas Soto». */
const nombreCorto = (razonSocial: string) => razonSocial.replace(/,?\s+(limitada|ltda\.?|spa|s\.a\.|e\.?i\.?r\.?l\.?)$/i, "");
const ANCHO = "(min-width: 80rem)";
// El ancho del panel en pantalla grande: se cambia arrastrando el borde y queda guardado.
const ANCHO_CHAT = { normal: 400, min: 280, max: 760, clave: "chat:ancho" } as const;
// En el legajo y en el cierre el contenido va en dos columnas: ahí el chat parte angosto y guarda
// su propio ancho, para no achicarlo en el resto de la plataforma.
const ANGOSTO = { normal: 300, clave: "chat:ancho:angosto", rutas: /^\/(legajo|cierre)(\/|$)/ } as const;
const ajustarAncho = (px: number) => Math.round(Math.min(ANCHO_CHAT.max, Math.max(ANCHO_CHAT.min, px)));
const TODAS = "todas";
const LARGO_MAXIMO = 1000;
const FORMATOS_DE_CARPETA = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.xlsx,.zip";
// Pasado este rato sin respuesta, se da por perdida y se dice.
const ESPERA_DEL_AGENTE_MS = 2 * 60_000;
const PREGUNTAS = [
  "¿Qué falta para el estado de pago?",
  "¿Quién está habilitado hoy?",
  "¿Qué observaciones siguen abiertas?",
  "¿Qué papeles vencen pronto?",
];

/**
 * El chat de la obra, a un clic en toda pantalla: una conversación por contratista y obra, donde escriben
 * la constructora y ese contratista, y donde quedan los avisos del agente. «Todas» las junta para
 * leer. Se abre desde el menú (en el teléfono, desde la barra de arriba): en pantalla ancha queda fijo a la derecha hasta que se cierra, y cada
 * quien lo encuentra como lo dejó. Cuando llega algo y nadie lo está mirando, el botón y la pestaña
 * dicen cuántos hay.
 */
export function Chat({
  inicial,
  esContratista,
  fijoAlEntrar,
}: {
  inicial: ChatDeLaObra;
  esContratista: boolean;
  /** Si en pantalla ancha se dejó abierto la última vez. */
  fijoAlEntrar: boolean;
}) {
  const ruta = usePathname();
  const [{ conversaciones, mensajes, agenteEncendido }, setChat] = useState(inicial);
  // Dos estados: en pantalla ancha el panel queda fijo al lado; en las demás se abre encima.
  const [abierto, setAbierto] = useState(false);
  const [fijo, setFijo] = useState(fijoAlEntrar);
  const [elegida, setElegida] = useState(TODAS);
  const [sinVer, setSinVer] = useState<string[]>([]);
  const [colores, setColores] = useState<Record<string, Color>>({});
  const [riesgos, setRiesgos] = useState<Record<string, number>>({});
  const [borrador, setBorrador] = useState("");
  // Lo que ya estaba escrito cuando se empezó a dictar: lo dictado se agrega después.
  const antesDeDictar = useRef("");
  // Mientras se dicta en vivo: lo ya escrito y lo dicho, aparte de lo que el reconocedor aún puede corregir.
  const [dictado, setDictado] = useState<{ seguro: string; provisional: string } | null>(null);
  const enviarAlTerminarDeDictar = useRef(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const [fallaDeCarpeta, setFallaDeCarpeta] = useState<string | null>(null);
  const [ayudaDeCarga, setAyudaDeCarga] = useState(false);
  const carpeta = useRef<HTMLInputElement>(null);
  const carpetaEntera = useRef<HTMLInputElement>(null);
  const [enviando, enviar] = useTransition();
  const router = useRouter();
  const conocidos = useRef(new Set(inicial.mensajes.map((m) => m.id)));
  const fin = useRef<HTMLDivElement>(null);
  const titulo = useRef("");

  const nombreDe = (c: ChatDeLaObra["conversaciones"][number]) => (esContratista ? c.obra : `${c.contratista} · ${c.obra}`);
  // Con una sola conversación no hay nada que elegir: se escribe directo en ella.
  const unica = conversaciones.length === 1 ? conversaciones[0]!.contratoMarcoId : null;
  const actual = unica ?? (conversaciones.some((c) => c.contratoMarcoId === elegida) ? elegida : TODAS);
  const visibles = actual === TODAS ? mensajes : mensajes.filter((m) => m.contratoMarcoId === actual);
  const porId = new Map(mensajes.map((m) => [m.id, m]));
  // Lo que el agente dice de cada trabajador en una misma tanda (una carpeta de tres) va en una sola
  // tarjeta, una fila por persona: su veredicto y, plegado, el aviso formal que le mandó.
  const juntos: { mensaje: MensajeDelChat; filas: FilaDeLaTanda[] }[] = [];
  for (const mensaje of visibles) {
    const revision = mensaje.revision && (mensaje.clase === "veredicto" || mensaje.esAviso) ? mensaje.revision : null;
    if (!revision) {
      juntos.push({ mensaje, filas: [] });
      continue;
    }
    const aviso = mensaje.esAviso ? { asunto: mensaje.asunto, texto: mensaje.texto } : null;
    const tanda = juntos.findLast(
      (j) =>
        j.filas.length > 0 &&
        j.mensaje.contratoMarcoId === mensaje.contratoMarcoId &&
        Date.parse(mensaje.creadoEn) - Date.parse(j.mensaje.creadoEn) < TANDA_MS,
    );
    const fila = tanda?.filas.find((f) => f.revision.asignacionId === revision.asignacionId);
    if (fila) fila.aviso ??= aviso;
    else if (tanda) tanda.filas.push({ revision, aviso });
    else juntos.push({ mensaje, filas: [{ revision, aviso }] });
  }
  const sinVerEn = (clave: string) => sinVer.filter((id) => porId.get(id)?.contratoMarcoId === clave).length;

  // Una pestaña por conversación, con el color del semáforo: primero las rojas, después las
  // amarillas y las verdes; dentro del mismo color, por nombre.
  const repetidos = (nombre: string) => conversaciones.filter((c) => nombreCorto(c.contratista) === nombre).length > 1;
  const pestanas = conversaciones
    .map((c) => {
      const corto = nombreCorto(c.contratista);
      return {
        clave: c.contratoMarcoId,
        nombre: esContratista ? c.obra : repetidos(corto) ? `${corto} · ${c.obra}` : corto,
        color: colores[c.contratoMarcoId],
        nuevos: sinVerEn(c.contratoMarcoId),
      };
    })
    .sort((a, b) => (a.color ? RIESGO[a.color] : 3) - (b.color ? RIESGO[b.color] : 3) || a.nombre.localeCompare(b.nombre, "es"));

  const ahora = useRef({ abierto, fijo, elegida: actual, porId });
  useEffect(() => {
    ahora.current = { abierto, fijo, elegida: actual, porId };
  });
  const panelALaVista = () => !document.hidden && (window.matchMedia(ANCHO).matches ? ahora.current.fijo : ahora.current.abierto);

  function mostrar(si: boolean) {
    if (window.matchMedia(ANCHO).matches) {
      setFijo(si);
      document.cookie = `chat=${si ? "abierto" : "cerrado"}; path=/; max-age=31536000; samesite=lax`;
    } else setAbierto(si);
    if (si) marcarVistos(actual);
  }

  // En la página de un contrato marco el chat se abre en la conversación de ese contratista.
  useEffect(() => {
    const contratoMarcoId = ruta.match(/\/contrato-marco\/([^/]+)/)?.[1];
    if (contratoMarcoId) setElegida(contratoMarcoId);
  }, [ruta]);

  /** Lo que la persona ya tiene delante deja de contar como nuevo. */
  function marcarVistos(clave: string) {
    setSinVer((antes) => (clave === TODAS ? [] : antes.filter((id) => ahora.current.porId.get(id)?.contratoMarcoId !== clave)));
  }

  /** Pone el chat al día y cuenta como nuevo lo que llegó sin que nadie lo estuviera mirando. */
  function ponerAlDia(recibido: ChatDeLaObra) {
    const seVe = panelALaVista();
    const enPantalla = (m: MensajeDelChat) =>
      m.esMio || (seVe && (ahora.current.elegida === TODAS || m.contratoMarcoId === ahora.current.elegida));
    const llegaron = recibido.mensajes.filter((m) => !conocidos.current.has(m.id));
    llegaron.forEach((m) => conocidos.current.add(m.id));
    setChat(recibido);
    const pendientes = llegaron.filter((m) => !enPantalla(m)).map((m) => m.id);
    if (pendientes.length > 0) setSinVer((antes) => [...antes, ...pendientes]);
  }

  useEffect(() => {
    async function revisar() {
      try {
        const respuesta = await fetch("/api/chat", { cache: "no-store" });
        if (respuesta.ok) ponerAlDia((await respuesta.json()) as ChatDeLaObra);
      } catch {
        // Sin conexión no hay nada que avisar: se vuelve a intentar en la próxima vuelta.
      }
    }
    const alVolver = () => {
      if (panelALaVista()) marcarVistos(ahora.current.elegida);
    };
    async function pedirColores() {
      try {
        const respuesta = await fetch("/api/chat?semaforo", { cache: "no-store" });
        if (!respuesta.ok) return;
        const recibido = (await respuesta.json()) as { colores: Record<string, Color>; riesgos?: Record<string, number> };
        setColores(recibido.colores);
        setRiesgos(recibido.riesgos ?? {});
      } catch {
        // Sin color las pestañas siguen sirviendo.
      }
    }
    void pedirColores();
    const relojDelSemaforo = setInterval(pedirColores, SEMAFORO_CADA_MS);
    const reloj = setInterval(revisar, CADA_MS);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(reloj);
      clearInterval(relojDelSemaforo);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  // El botón vive en el menú: pide abrir o cerrar, y desde aquí se le dice cuántos hay sin ver.
  const alternar = useRef(() => {});
  useEffect(() => {
    alternar.current = () => mostrar(!(window.matchMedia(ANCHO).matches ? fijo : abierto));
  });
  useEffect(() => {
    const pedido = () => alternar.current();
    window.addEventListener(CHAT.alternar, pedido);
    return () => window.removeEventListener(CHAT.alternar, pedido);
  }, []);

  useEffect(() => {
    const nuevos = sinVer.length;
    window.dispatchEvent(new CustomEvent(CHAT.nuevos, { detail: nuevos }));
    if (nuevos > 0) {
      if (!titulo.current) titulo.current = document.title;
      document.title = `(${nuevos}) ${nuevos === 1 ? "Mensaje nuevo" : "Mensajes nuevos"} · ${titulo.current}`;
    } else if (titulo.current) {
      document.title = titulo.current;
      titulo.current = "";
    }
  }, [sinVer]);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: "end" });
  }, [mensajes.length, abierto, fijo, actual]);

  // En el teléfono el teclado tapa la parte de abajo de la pantalla: el panel se ajusta a lo que
  // queda a la vista, para que el campo de escribir quede siempre sobre el teclado.
  const panel = useRef<HTMLElement>(null);
  const angosto = ANGOSTO.rutas.test(ruta);
  const delAncho = angosto ? ANGOSTO : ANCHO_CHAT;
  const [ancho, setAncho] = useState<number>(ANCHO_CHAT.normal);
  const arrastre = useRef<{ x: number; ancho: number } | null>(null);
  useEffect(() => {
    const guardado = Number(localStorage.getItem(delAncho.clave));
    setAncho(ajustarAncho(guardado || delAncho.normal));
  }, [delAncho]);
  const guardarAncho = (px: number) => {
    const nuevo = ajustarAncho(px);
    setAncho(nuevo);
    localStorage.setItem(delAncho.clave, String(nuevo));
  };
  useEffect(() => {
    const vista = window.visualViewport;
    if (!abierto || !vista) return;
    const ajustar = () => {
      const p = panel.current;
      if (!p) return;
      if (window.matchMedia(ANCHO).matches) {
        p.style.removeProperty("height");
        p.style.removeProperty("top");
        return;
      }
      p.style.height = `${vista.height}px`;
      p.style.top = `${vista.offsetTop}px`;
      fin.current?.scrollIntoView({ block: "end" });
    };
    ajustar();
    vista.addEventListener("resize", ajustar);
    vista.addEventListener("scroll", ajustar);
    return () => {
      vista.removeEventListener("resize", ajustar);
      vista.removeEventListener("scroll", ajustar);
      panel.current?.style.removeProperty("height");
      panel.current?.style.removeProperty("top");
    };
  }, [abierto]);

  // Al terminar de dictar, el cursor vuelve al campo; si se terminó con Enter, se envía lo dicho.
  const estabaDictando = useRef(false);
  useEffect(() => {
    if (dictado) {
      estabaDictando.current = true;
      return;
    }
    if (!estabaDictando.current) return;
    estabaDictando.current = false;
    if (enviarAlTerminarDeDictar.current) {
      enviarAlTerminarDeDictar.current = false;
      if (borrador.trim()) mandar();
      return;
    }
    campo.current?.focus();
  }, [dictado]);

  function mandar(alAgente = false, pregunta?: string) {
    const texto = (pregunta ?? borrador).trim();
    if (!texto || actual === TODAS || enviando) return;
    enviar(async () => {
      ponerAlDia(await enviarMensaje(actual, texto, alAgente));
      if (!pregunta) setBorrador("");
    });
  }
  /** El contratista elige los papeles de su gente, sueltos o en un .zip, y van al agente sin salir del chat. */
  function subirCarpeta(elegidos: FileList | null) {
    // De una carpeta entera llegan también archivos ocultos y de otros formatos: esos no van.
    const archivos = [...(elegidos ?? [])].filter(
      ({ name }) => !name.startsWith(".") && FORMATOS_DE_CARPETA.split(",").some((formato) => name.toLowerCase().endsWith(formato)),
    );
    if (elegidos && elegidos.length > 0 && archivos.length === 0) setFallaDeCarpeta("En esa carpeta no hay archivos que se puedan leer: PDF, fotos, planillas o un .zip.");
    if (archivos.length === 0 || actual === TODAS || enviando) return;
    const datos = new FormData();
    for (const archivo of archivos) datos.append("archivos", archivo);
    datos.set("envio", crypto.randomUUID());
    setFallaDeCarpeta(null);
    enviar(async () => {
      const antes = new Set(conocidos.current);
      const resultado = await subirCarpetaAlChat(actual, datos);
      if ("falla" in resultado) setFallaDeCarpeta(resultado.falla);
      else {
        ponerAlDia(resultado);
        // La carpeta se sigue en su pantalla: ahí aparece cada trabajador a medida que el agente lo lee.
        const avance = resultado.mensajes.find((m) => !antes.has(m.id) && m.enlace?.href.startsWith("/contratista/carpeta?"))?.enlace;
        if (avance) {
          if (!window.matchMedia(ANCHO).matches) setAbierto(false);
          router.push(avance.href);
        }
      }
      if (carpeta.current) carpeta.current.value = "";
      if (carpetaEntera.current) carpetaEntera.current.value = "";
    });
  }
  const sinRespuesta = visibles.filter((m) => m.alAgente && !m.respondido);
  const reciente = (m: MensajeDelChat) => Date.now() - Date.parse(m.creadoEn) < ESPERA_DEL_AGENTE_MS;
  const esperandoAlAgente = agenteEncendido && sinRespuesta.some(reciente);
  // Solo por la última pregunta: una vieja sin respuesta no deja el aviso pegado para siempre.
  const ultima = visibles.findLast((m) => m.alAgente);
  const agenteNoRespondio =
    agenteEncendido &&
    !esperandoAlAgente && ultima != null && !ultima.respondido && ultima.esMio && Date.now() - Date.parse(ultima.creadoEn) < 15 * 60_000;

  return (
    <>
      <aside
        ref={panel}
        aria-label="Chat de la obra"
        className={cx(
          "fixed inset-y-0 right-0 z-30 w-full print:hidden! md:w-(--ancho-chat) md:max-w-[90vw] xl:sticky xl:top-0 xl:z-auto xl:h-dvh xl:max-w-[50vw] xl:shrink-0 xl:py-2 xl:pr-2",
          abierto ? "flex" : "hidden",
          fijo ? "xl:flex" : "xl:hidden",
        )}
        style={{ "--ancho-chat": `${ancho}px` } as React.CSSProperties}
      >
        {/* El tirador del borde: se arrastra para agrandar o achicar el chat; doble clic lo deja como estaba. */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Ancho del chat"
          aria-valuemin={ANCHO_CHAT.min}
          aria-valuemax={ANCHO_CHAT.max}
          aria-valuenow={ancho}
          tabIndex={0}
          title="Arrastra para cambiar el ancho"
          onPointerDown={(e) => {
            arrastre.current = { x: e.clientX, ancho };
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (arrastre.current) setAncho(ajustarAncho(arrastre.current.ancho + arrastre.current.x - e.clientX));
          }}
          onPointerUp={(e) => {
            if (!arrastre.current) return;
            guardarAncho(arrastre.current.ancho + arrastre.current.x - e.clientX);
            arrastre.current = null;
          }}
          onPointerCancel={() => (arrastre.current = null)}
          onDoubleClick={() => guardarAncho(delAncho.normal)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") guardarAncho(ancho + 40);
            else if (e.key === "ArrowRight") guardarAncho(ancho - 40);
            else return;
            e.preventDefault();
          }}
          className="group absolute inset-y-0 -left-2 z-10 hidden w-4 cursor-col-resize touch-none items-center justify-center outline-none md:flex"
        >
          <span
            aria-hidden
            className="h-14 w-1.5 rounded-full bg-borde-fuerte transition-colors group-hover:bg-primario group-focus-visible:bg-primario group-active:bg-primario"
          />
        </div>
        <div className="flex min-h-0 w-full flex-col bg-superficie shadow-flota xl:rounded-grande xl:border xl:border-borde xl:shadow-none">
          <header className="border-b border-borde py-3 pr-2 pl-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-15 font-medium">Chat de la obra</h2>
                <p className="text-13 text-texto-suave">
                  {unica
                    ? nombreDe(conversaciones[0]!)
                    : esContratista
                      ? "Una conversación por obra, con la constructora."
                      : "Una conversación por contratista y obra."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => mostrar(false)}
                aria-label="Cerrar el chat"
                title="Cerrar el chat"
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-texto-suave hover:bg-hundido xl:size-9"
              >
                <X size={20} strokeWidth={1.75} aria-hidden />
              </button>
            </div>
            {conversaciones.length > 1 && (
              <div
                role="tablist"
                aria-label="Conversaciones"
                className="-mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] xl:mx-0 xl:flex-wrap xl:overflow-visible xl:px-0 xl:pr-2 xl:pb-0"
              >
                {[{ clave: TODAS, nombre: "Todos", color: undefined, nuevos: sinVer.length }, ...pestanas].map((pestana) => (
                  <button
                    key={pestana.clave}
                    type="button"
                    role="tab"
                    aria-selected={pestana.clave === actual}
                    onClick={() => {
                      setElegida(pestana.clave);
                      marcarVistos(pestana.clave);
                    }}
                    className={cx(
                      "flex h-11 max-w-full shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-15 transition-colors duration-150 xl:h-8 xl:shrink xl:px-2.5 xl:text-13",
                      pestana.clave === actual
                        ? "border-primario bg-primario-suave font-medium text-primario"
                        : "border-borde-fuerte text-texto-suave hover:bg-hundido hover:text-texto",
                    )}
                  >
                    {pestana.color && (
                      <span className={cx("size-2 shrink-0 rounded-full", PUNTO[pestana.color])}>
                        <span className="sr-only">{pestana.color}</span>
                      </span>
                    )}
                    <span className="truncate">{pestana.nombre}</span>
                    {pestana.nuevos > 0 && (
                      <span className="rounded-full bg-primario px-1.5 text-13 text-sobre-primario tabular-nums">{pestana.nuevos}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
            {actual !== TODAS && (riesgos[actual] ?? 0) > 0 && (
              <p className="mt-2 pr-2 text-13 text-texto-suave tabular-nums">
                Monto en riesgo estimado: <b className="text-texto">${riesgos[actual]!.toLocaleString("es-CL")}</b>. Estimación de
                cotizaciones impagas, por confirmar con el abogado y Previred.
              </p>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite">
            {visibles.length === 0 ? (
              <p className="px-1 py-6 text-center text-15 text-texto-suave">Todavía no hay mensajes.</p>
            ) : (
              <ul className="space-y-2.5">
                {juntos.map(({ mensaje, filas }) => (
                  <li
                    key={mensaje.id}
                    className={cx(
                      "rounded-bloque px-3 py-2.5",
                      mensaje.esMio ? "ml-8" : mensaje.autor && "mr-8",
                      filas.length > 0
                        ? "border border-borde bg-superficie"
                        : mensaje.clase === "falla"
                        ? "bg-mal-suave"
                        : mensaje.clase === "escalamiento" || mensaje.clase === "plazo"
                        ? "bg-ojo-suave"
                        : mensaje.esAviso
                          ? // Un aviso formal se distingue de lo conversado: tarjeta blanca con el borde del color de la app.
                            "border border-borde border-l-[3px] border-l-primario bg-superficie"
                          : mensaje.esMio
                          ? "bg-primario-suave"
                          : mensaje.autor
                            ? "border border-borde bg-superficie"
                            : "bg-hundido",
                    )}
                  >
                    <p className="flex items-center gap-1 text-13 text-texto-tenue">
                      {!mensaje.autor && <ScanSearch size={13} strokeWidth={1.75} aria-hidden className="shrink-0" />}
                      <span>
                      {filas.length > 0
                        ? "Revisión del agente"
                        : mensaje.esAviso
                        ? `${CLASE[mensaje.clase]} para ${mensaje.esParaMi ? "tu empresa" : mensaje.para}`
                        : mensaje.autor
                          ? `${mensaje.esMio ? "Tú" : mensaje.autor}${mensaje.empresa && !mensaje.esMio ? `, ${mensaje.empresa}` : ""}`
                          : CLASE[mensaje.clase] || "Agente"}
                      , {momentoCorto(new Date(mensaje.creadoEn))}
                      </span>
                    </p>
                    {mensaje.asunto && filas.length === 0 && <p className="mt-0.5 text-15 font-medium">{mensaje.asunto}</p>}
                    {mensaje.autor ? (
                      <p className="mt-0.5 whitespace-pre-line text-15 text-texto [overflow-wrap:anywhere]">{mensaje.texto}</p>
                    ) : filas.length > 0 ? (
                      <RevisionesJuntas filas={filas} alIr={() => setAbierto(false)} />
                    ) : mensaje.carpeta ? (
                      <ResumenDeCarpeta carpeta={mensaje.carpeta} alIr={() => setAbierto(false)} />
                    ) : (
                      // Lo del agente puede traer listas y negritas: se muestra con formato, sin HTML. Lo largo se pliega.
                      <Plegable lineas={4} className="mt-0.5">
                        <TextoConFormato texto={mensaje.texto} className={cx("text-15", mensaje.esAviso ? "text-texto-suave" : "text-texto")} />
                      </Plegable>
                    )}
                    {mensaje.enlace && <Accion {...mensaje.enlace} alIr={() => setAbierto(false)} />}
                    {mensaje.clase === "solicitud" &&
                      (mensaje.resuelta ? (
                        <p className="mt-1 text-13 font-medium text-texto-suave">Cumplida</p>
                      ) : (
                        !esContratista && (
                          <button
                            type="button"
                            disabled={enviando}
                            onClick={() => enviar(async () => ponerAlDia(await marcarCumplida(mensaje.id)))}
                            className={cx(boton("secundario", "chico"), "mt-2")}
                          >
                            Marcar como cumplida
                          </button>
                        )
                      ))}
                    {actual === TODAS && (
                      <p className="mt-1 text-13 text-texto-tenue">
                        {esContratista ? "" : (conversaciones.find((c) => c.contratoMarcoId === mensaje.contratoMarcoId)?.contratista ?? "")}
                        {mensaje.contratoMarcoId && !esContratista ? " · " : ""}
                        {mensaje.obra}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {esperandoAlAgente && <p className="mt-2.5 px-1 text-13 text-texto-suave">El agente está revisando…</p>}
            {agenteNoRespondio && <p className="mt-2.5 px-1 text-13 text-mal">El agente no pudo responder, intenta de nuevo.</p>}
            <div ref={fin} />
          </div>

          <footer className="border-t border-borde px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            {actual === TODAS ? (
              <p className="px-1 text-13 text-texto-suave">Elige {esContratista ? "una obra" : "un contratista"} arriba para escribir.</p>
            ) : (
              <form
                onSubmit={(evento) => {
                  evento.preventDefault();
                  mandar();
                }}
                className="grid grid-cols-[minmax(0,1fr)] gap-2"
              >
                <div
                  className={cx(
                    "-mx-3 flex min-w-0 gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] *:shrink-0",
                    !agenteEncendido && "hidden",
                  )}
                >
                  {PREGUNTAS.map((pregunta) => (
                    <button
                      key={pregunta}
                      type="button"
                      disabled={enviando}
                      onClick={() => mandar(true, pregunta)}
                      className="min-h-11 cursor-pointer rounded-full border border-borde-fuerte px-3 py-1 text-15 whitespace-nowrap text-texto-suave hover:bg-hundido hover:text-texto disabled:opacity-50 xl:min-h-0 xl:px-2.5 xl:text-13"
                    >
                      {pregunta}
                    </button>
                  ))}
                </div>
                {/* El campo de escribir, como una tarjeta: el texto arriba y las acciones en una fila abajo. */}
                <div
                  className={cx(
                    "rounded-[20px] border bg-superficie px-1.5 pt-1.5 pb-1 shadow-[0_1px_8px_rgba(0,0,0,0.06)] transition-colors",
                    dictado ? "border-mal ring-2 ring-mal/20" : "border-borde-fuerte focus-within:border-texto-tenue",
                  )}
                >
                  <label className="block">
                    <span className="sr-only">Escribe un mensaje</span>
                    <textarea
                      ref={campo}
                      value={borrador}
                      onChange={(evento) => setBorrador(evento.target.value)}
                      onKeyDown={(evento) => {
                        if (evento.key === "Enter" && !evento.shiftKey) {
                          evento.preventDefault();
                          mandar();
                        }
                      }}
                      rows={1}
                      maxLength={LARGO_MAXIMO}
                      placeholder={`${esContratista ? "Escríbele a la constructora" : "Escríbele al contratista"}${agenteEncendido ? ", o al agente con @agente" : ""}`}
                      className={cx(
                        "block max-h-40 min-h-11 w-full resize-none bg-transparent px-2.5 py-2 text-[16px] text-texto outline-none [field-sizing:content] placeholder:text-texto-tenue xl:text-15",
                        dictado && "hidden",
                      )}
                    />
                  </label>
                  {dictado && (
                    // Lo que el reconocedor todavía puede corregir va en cursiva, como en un dictado del teléfono.
                    <p aria-hidden className="max-h-40 min-h-11 overflow-y-auto px-2.5 py-2 text-[16px] break-words whitespace-pre-wrap text-texto xl:text-15">
                      {[antesDeDictar.current, dictado.seguro].filter(Boolean).join(" ")}
                      {dictado.provisional && (
                        <i className="text-texto-suave">
                          {antesDeDictar.current || dictado.seguro ? " " : ""}
                          {dictado.provisional}
                        </i>
                      )}
                      {!antesDeDictar.current && !dictado.seguro && !dictado.provisional && <span className="text-texto-tenue">Habla, te escucho…</span>}
                    </p>
                  )}
                  {esContratista && ayudaDeCarga && (
                    <div id="ayuda-de-carga" className="rounded-bloque border border-borde bg-realce px-3 py-3 text-13 text-texto">
                      <p className="text-15 font-medium">Subir papeles de trabajadores</p>
                      <p className="mt-1 text-texto-suave">
                        Sube los papeles de una persona o de toda la cuadrilla. El agente lee cada papel, lo asigna a su
                        trabajador y te muestra lo que entendió. No crea a nadie hasta que confirmes.
                      </p>
                      <ul className="mt-2 grid gap-2">
                        <li>
                          <button
                            type="button"
                            disabled={enviando}
                            onClick={() => {
                              setAyudaDeCarga(false);
                              carpeta.current?.click();
                            }}
                            className={boton("secundario", "chico")}
                          >
                            <Plus size={14} strokeWidth={2} aria-hidden />
                            Elegir archivos o un .zip
                          </button>
                          <span className="mt-1 block text-texto-suave">
                            Uno o varios PDF, fotos o planillas, o un .zip con todo. Sirve un solo PDF con todos los papeles de una
                            persona: el agente lo separa.
                          </span>
                        </li>
                        <li>
                          <button
                            type="button"
                            disabled={enviando}
                            onClick={() => {
                              setAyudaDeCarga(false);
                              carpetaEntera.current?.click();
                            }}
                            className={boton("secundario", "chico")}
                          >
                            <FolderUp size={14} strokeWidth={2} aria-hidden />
                            Elegir una carpeta entera
                          </button>
                          <span className="mt-1 block text-texto-suave">
                            La carpeta de tu cuadrilla, con o sin subcarpetas por trabajador. El navegador te va a preguntar si
                            quieres subir todos sus archivos.
                          </span>
                        </li>
                      </ul>
                      <p className="mt-2 text-texto-tenue">
                        Hasta 80 archivos, de 10 MB cada uno. No subas certificados de antecedentes ni papeles con datos de salud. Los
                        papeles tienen que ser de trabajadores de esta obra.
                      </p>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1">
                    {esContratista && (
                      <>
                        <input
                          ref={carpeta}
                          type="file"
                          multiple
                          accept={FORMATOS_DE_CARPETA}
                          className="sr-only"
                          tabIndex={-1}
                          aria-hidden
                          onChange={(evento) => subirCarpeta(evento.target.files)}
                        />
                        <button
                          type="button"
                          disabled={enviando}
                          onClick={() => setAyudaDeCarga((abierta) => !abierta)}
                          aria-expanded={ayudaDeCarga}
                          aria-controls="ayuda-de-carga"
                          aria-label="Subir papeles de trabajadores"
                          title="Subir papeles de trabajadores"
                          className={cx(boton("fantasma", "chico"), "size-9! p-0! text-texto! max-xl:size-11! [&_svg]:shrink-0")}
                        >
                          {enviando ? (
                            <LoaderCircle size={22} strokeWidth={2} aria-hidden className="motion-safe:animate-spin" />
                          ) : (
                            <Plus size={24} strokeWidth={2} aria-hidden />
                          )}
                        </button>
                        {/* El explorador de archivos no deja marcar una carpeta: para eso va este otro botón. */}
                        <input
                          ref={carpetaEntera}
                          type="file"
                          multiple
                          className="sr-only"
                          tabIndex={-1}
                          aria-hidden
                          {...{ webkitdirectory: "" }}
                          onChange={(evento) => subirCarpeta(evento.target.files)}
                        />
                      </>
                    )}
                    <button
                      type="button"
                      disabled={enviando || !borrador.trim() || !agenteEncendido}
                      title={agenteEncendido ? undefined : "El agente del chat está apagado en este despliegue"}
                      onClick={() => mandar(true)}
                      className={cx(boton("fantasma", "chico"), "h-9! px-2.5 max-xl:h-11! max-xl:text-15")}
                    >
                      <ScanSearch size={18} strokeWidth={2} aria-hidden />
                      Preguntar al agente
                    </button>
                    <span className="ml-auto" />
                    <Dictar
                      deshabilitado={enviando}
                      alEmpezar={() => (antesDeDictar.current = borrador.trimEnd())}
                      alEnter={() => (enviarAlTerminarDeDictar.current = true)}
                      alEscuchar={(escuchando) => setDictado(escuchando ? { seguro: "", provisional: "" } : null)}
                      alDictar={(seguro, provisional) => {
                        setDictado((d) => d && { seguro, provisional });
                        const texto = [antesDeDictar.current, seguro, provisional].filter(Boolean).join(" ");
                        setBorrador(texto.slice(0, LARGO_MAXIMO));
                      }}
                    />
                    <button
                      type="submit"
                      disabled={enviando || !borrador.trim()}
                      aria-label="Enviar"
                      title="Enviar"
                      className={cx(boton("principal", "chico"), "size-9! p-0! max-xl:size-11! [&_svg]:shrink-0")}
                    >
                      <ArrowUp size={22} strokeWidth={2.25} aria-hidden />
                    </button>
                  </div>
                </div>
              </form>
            )}
            {fallaDeCarpeta && <p className="mt-2 px-1 text-13 text-mal">{fallaDeCarpeta}</p>}
            <p className="mt-2 px-1 text-13 text-texto-tenue">
              No escribas sueldos ni datos de salud. El chat no reemplaza cartas, anexos ni avisos formales.{" "}
              <Link href="/alertas" className={enlace} onClick={() => setAbierto(false)}>
                {esContratista ? "Ver mis avisos" : "Ver las alertas"}
              </Link>
            </p>
          </footer>
        </div>
      </aside>

      {/* Solo en el teléfono, en la barra de arriba. En lo demás se abre desde el menú: flotando tapaba acciones. */}
      {!abierto && (
        <button
          type="button"
          onClick={() => mostrar(true)}
          className={cx(
            // Va en suave, para no competir con la acción principal de cada pantalla.
            boton("secundario"),
            "fixed top-1.5 right-3 z-20 border-transparent! bg-primario-suave text-primario! hover:bg-primario-suave md:hidden print:hidden",
          )}
        >
          <MessageSquare size={18} strokeWidth={1.75} aria-hidden />
          <span>
            Chat<span className="sr-only"> de la obra</span>
          </span>
          {sinVer.length > 0 && (
            <span className="rounded-full bg-primario px-1.5 text-13 text-sobre-primario tabular-nums">{sinVer.length}</span>
          )}
        </button>
      )}
    </>
  );
}
