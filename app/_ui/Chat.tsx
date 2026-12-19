"use client";

import { MessageSquare, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { MensajeDelChat } from "@/lib/avisos/chat";
import { boton, cx, enlace } from "./estilos";
import { momentoCorto } from "./formato";

const TIPO = { aviso: "Aviso", recordatorio: "Recordatorio", escalamiento: "Para resolver" } as const;
const CADA_MS = 15_000;
const ANCHO = "(min-width: 80rem)";
const TODAS = "todas";

/** Las conversaciones que hay en los mensajes: una por contratista y obra, por nombre. */
function conversacionesDe(mensajes: MensajeDelChat[], esContratista: boolean) {
  const vistas = new Map<string, string>();
  for (const { conversacion, obra } of mensajes) {
    if (conversacion) vistas.set(conversacion.clave, esContratista ? obra : `${conversacion.contratista} · ${obra}`);
  }
  return [...vistas].map(([clave, nombre]) => ({ clave, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * El chat de la obra: los avisos del agente leídos como conversación, siempre a la vista.
 * Hay una conversación por contratista y obra, y «Todas» las junta. En pantalla ancha va
 * fijo a la derecha; en teléfono se abre con un botón. Es solo de lectura. Cuando llega algo
 * y nadie lo está mirando, la pestaña dice cuántos hay.
 */
export function Chat({ iniciales, esContratista }: { iniciales: MensajeDelChat[]; esContratista: boolean }) {
  const ruta = usePathname();
  const [mensajes, setMensajes] = useState(iniciales);
  const [abierto, setAbierto] = useState(false);
  const [elegida, setElegida] = useState(TODAS);
  const [sinVer, setSinVer] = useState<string[]>([]);
  const conocidos = useRef(new Set(iniciales.map((m) => m.id)));
  const ahora = useRef({ abierto, elegida });
  const fin = useRef<HTMLDivElement>(null);
  const titulo = useRef("");

  const conversaciones = conversacionesDe(mensajes, esContratista);
  const actual = conversaciones.some((c) => c.clave === elegida) ? elegida : TODAS;
  const visibles = actual === TODAS ? mensajes : mensajes.filter((m) => m.conversacion?.clave === actual);
  const porId = new Map(mensajes.map((m) => [m.id, m]));
  const sinVerEn = (clave: string) => sinVer.filter((id) => porId.get(id)?.conversacion?.clave === clave).length;

  const conocidosAhora = useRef(porId);
  useEffect(() => {
    ahora.current = { abierto, elegida: actual };
    conocidosAhora.current = porId;
  });

  // En la página de un contrato marco el chat se abre en la conversación de ese contratista.
  useEffect(() => {
    const contratoMarcoId = ruta.match(/\/contrato-marco\/([^/]+)/)?.[1];
    const suya = contratoMarcoId && mensajes.find((m) => m.contratoMarcoId === contratoMarcoId)?.conversacion?.clave;
    if (suya) setElegida(suya);
    // Solo al cambiar de página: un mensaje nuevo no mueve la conversación que la persona eligió.
  }, [ruta]);

  useEffect(() => {
    const panelALaVista = () => !document.hidden && (window.matchMedia(ANCHO).matches || ahora.current.abierto);
    const enPantalla = (m: MensajeDelChat) =>
      panelALaVista() && (ahora.current.elegida === TODAS || m.conversacion?.clave === ahora.current.elegida);

    async function revisar() {
      try {
        const respuesta = await fetch("/api/chat", { cache: "no-store" });
        if (!respuesta.ok) return;
        const { mensajes: recibidos } = (await respuesta.json()) as { mensajes: MensajeDelChat[] };
        const llegaron = recibidos.filter((m) => !conocidos.current.has(m.id));
        if (llegaron.length === 0) return;
        llegaron.forEach((m) => conocidos.current.add(m.id));
        setMensajes(recibidos);
        const pendientes = llegaron.filter((m) => !enPantalla(m)).map((m) => m.id);
        if (pendientes.length > 0) setSinVer((antes) => [...antes, ...pendientes]);
      } catch {
        // Sin conexión no hay nada que avisar: se vuelve a intentar en la próxima vuelta.
      }
    }

    const alVolver = () => {
      if (panelALaVista()) marcarVistos(ahora.current.elegida);
    };
    const reloj = setInterval(revisar, CADA_MS);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  /** Lo que la persona ya tiene delante deja de contar como nuevo. */
  function marcarVistos(clave: string) {
    setSinVer((antes) => {
      if (clave === TODAS) return [];
      return antes.filter((id) => {
        const mensaje = conocidosAhora.current.get(id);
        return mensaje ? mensaje.conversacion?.clave !== clave : false;
      });
    });
  }
  useEffect(() => {
    const nuevos = sinVer.length;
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
  }, [mensajes, abierto, actual]);

  return (
    <>
      <aside
        aria-label="Chat de la obra"
        className={cx(
          "fixed inset-y-0 right-0 z-30 w-full max-w-sm print:hidden! xl:sticky xl:top-0 xl:z-auto xl:flex xl:h-dvh xl:w-80 xl:shrink-0 xl:py-2 xl:pr-2",
          abierto ? "flex" : "hidden",
        )}
      >
        <div className="flex min-h-0 w-full flex-col bg-superficie shadow-flota xl:rounded-grande xl:border xl:border-borde xl:shadow-none">
          <header className="border-b border-borde py-3 pr-2 pl-4">
            <div className="flex items-start justify-between gap-2">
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
            </div>
            {conversaciones.length > 1 && (
              <label className="mt-2 block pr-2 text-13 text-texto-suave">
                <span className="sr-only">Conversación</span>
                <select
                  value={actual}
                  onChange={(evento) => {
                    setElegida(evento.target.value);
                    marcarVistos(evento.target.value);
                  }}
                  className="h-10 w-full rounded-fila border border-borde-fuerte bg-superficie px-2 text-15 text-texto"
                >
                  <option value={TODAS}>
                    {esContratista ? "Todas mis obras" : "Todos los contratistas"}
                    {sinVer.length > 0 ? ` (${sinVer.length})` : ""}
                  </option>
                  {conversaciones.map(({ clave, nombre }) => (
                    <option key={clave} value={clave}>
                      {nombre}
                      {sinVerEn(clave) > 0 ? ` (${sinVerEn(clave)})` : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3" aria-live="polite">
            {visibles.length === 0 ? (
              <p className="px-1 py-6 text-center text-15 text-texto-suave">Todavía no hay mensajes.</p>
            ) : (
              <ul className="space-y-2.5">
                {visibles.map((mensaje) => (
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
                    {actual === TODAS && (
                      <p className="mt-1 text-13 text-texto-tenue">
                        {mensaje.conversacion && !esContratista ? `${mensaje.conversacion.contratista} · ` : ""}
                        {mensaje.obra}
                      </p>
                    )}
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
            marcarVistos(actual);
          }}
          className={cx(boton("principal"), "fixed right-4 bottom-4 z-20 shadow-flota print:hidden xl:hidden")}
        >
          <MessageSquare size={18} strokeWidth={1.75} aria-hidden />
          Chat de la obra
          {sinVer.length > 0 && (
            <span className="rounded-full bg-sobre-primario px-1.5 text-13 text-primario tabular-nums">{sinVer.length}</span>
          )}
        </button>
      )}
    </>
  );
}
