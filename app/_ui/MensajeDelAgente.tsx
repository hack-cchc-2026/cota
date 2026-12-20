"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { CarpetaEnElChat, RevisionEnElChat } from "@/lib/chat";
import { cx, enlace } from "./estilos";
import { TextoConFormato } from "./TextoConFormato";

type EstadoEnElChat = RevisionEnElChat["estado"] | CarpetaEnElChat["personas"][number]["estado"];

// El color siempre va con su palabra: nadie tiene que adivinar qué significa un punto.
const ESTADO: Record<EstadoEnElChat, { texto: string; plural: string; punto: string; fondo: string }> = {
  no_apto: { texto: "No apto", plural: "No aptos", punto: "bg-mal", fondo: "bg-mal-suave" },
  observado: { texto: "Observado", plural: "Observados", punto: "bg-ojo", fondo: "bg-ojo-suave" },
  apto: { texto: "Apto", plural: "Aptos", punto: "bg-bien", fondo: "bg-bien-suave" },
  listo: { texto: "Listo para entrar", plural: "Listos para entrar", punto: "bg-bien", fondo: "bg-bien-suave" },
  nuevo: { texto: "No está en su lista", plural: "No están en su lista", punto: "border-[1.5px] border-texto-tenue", fondo: "bg-superficie" },
  sin_revisar: { texto: "Sin revisar", plural: "Sin revisar", punto: "border-[1.5px] border-borde-fuerte", fondo: "bg-superficie" },
};
const URGENCIA: EstadoEnElChat[] = ["no_apto", "observado", "nuevo", "sin_revisar", "listo", "apto"];

export function EtiquetaDeEstado({ estado, varios = false }: { estado: EstadoEnElChat; varios?: boolean }) {
  const e = ESTADO[estado];
  return (
    <span className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full border border-borde px-2 py-0.5 text-13 font-medium text-texto", e.fondo)}>
      <span aria-hidden className={cx("size-2 rounded-full", e.punto)} />
      {varios ? e.plural : e.texto}
    </span>
  );
}

/** Muestra unas líneas y, si hay más, un botón para leer el resto. */
export function Plegable({ lineas = 3, children, className }: { lineas?: 2 | 3 | 4; children: ReactNode; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [sobra, setSobra] = useState(false);
  // Se mide de nuevo si cambia el ancho: en el teléfono el chat se abre después de dibujarse.
  useLayoutEffect(() => {
    const el = caja.current;
    if (!el || abierto) return;
    const medir = () => setSobra(el.scrollHeight > el.clientHeight + 2);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [abierto, children]);
  return (
    <div className={className}>
      <div ref={caja} className={cx(!abierto && { 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4" }[lineas])}>
        {children}
      </div>
      {(sobra || abierto) && (
        <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className={cx(enlace, "mt-0.5 cursor-pointer text-13")}>
          {abierto ? "Ver menos" : "Ver más"}
        </button>
      )}
    </div>
  );
}

/** Lo que hay que hacer, al final del mensaje: lleva al lugar exacto. */
export function Accion({ href, nombre, alIr }: { href: string; nombre: string; alIr?: () => void }) {
  return (
    <Link
      href={href}
      onClick={alIr}
      className="mt-2 inline-flex min-h-11 items-center rounded-full border border-borde-fuerte bg-superficie px-3 text-15 font-medium text-texto transition-colors hover:bg-hundido xl:min-h-8 xl:text-13"
    >
      {nombre}
    </Link>
  );
}

type Fila = { revision: RevisionEnElChat; aviso: { asunto: string | null; texto: string } | null };

/** Un trabajador revisado: su nombre, su estado, qué hay que corregir y, plegado, el aviso que se le mandó. */
function FilaDeRevision({ revision, aviso, alIr }: Fila & { alIr?: () => void }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="text-15 font-medium text-texto">{revision.trabajador}</p>
        <EtiquetaDeEstado estado={revision.estado} />
      </div>
      {revision.problemas.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-15 text-texto marker:text-texto-tenue">
          {revision.problemas.map((problema, i) => (
            <li key={i}>
              <Plegable lineas={3}>{problema}</Plegable>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-x-3">
        <Accion {...revision.accion} alIr={alIr} />
        {aviso && (
          <details className="group mt-2 w-full">
            <summary className={cx(enlace, "w-fit cursor-pointer list-none text-13 [&::-webkit-details-marker]:hidden")}>
              <span className="group-open:hidden">Leer el aviso formal</span>
              <span className="hidden group-open:inline">Ocultar el aviso</span>
            </summary>
            <div className="mt-1.5 rounded-fila border-l-[3px] border-primario bg-hundido px-3 py-2">
              {aviso.asunto && <p className="text-15 font-medium text-texto">{aviso.asunto}</p>}
              <TextoConFormato texto={aviso.texto} className="mt-0.5 text-15 text-texto-suave" />
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

/** Lo que el agente revisó en una tanda, en una sola tarjeta: lo más urgente arriba. */
export function RevisionesJuntas({ filas, alIr }: { filas: Fila[]; alIr?: () => void }) {
  const ordenadas = [...filas].sort((a, b) => URGENCIA.indexOf(a.revision.estado) - URGENCIA.indexOf(b.revision.estado));
  const porCorregir = filas.filter((f) => f.revision.estado !== "apto").length;
  return (
    <>
      {filas.length > 1 && (
      <p className="mt-0.5 text-15 font-medium text-texto">
        {`Revisé a ${filas.length} trabajadores${porCorregir > 0 ? `: ${porCorregir === filas.length ? "todos tienen" : porCorregir === 1 ? "uno tiene" : `${porCorregir} tienen`} algo por corregir` : ""}`}
      </p>
      )}
      <ul className={cx("divide-y divide-borde", filas.length > 1 ? "mt-2" : "mt-1")}>
        {ordenadas.map((fila) => (
          <li key={fila.revision.asignacionId} className="py-3 first:pt-1 last:pb-0">
            <FilaDeRevision {...fila} alIr={alIr} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** «Ordené su carpeta»: quiénes venían, agrupados por cómo quedaron. */
export function ResumenDeCarpeta({ carpeta, alIr }: { carpeta: CarpetaEnElChat; alIr?: () => void }) {
  const grupos = new Map<string, { estado: EstadoEnElChat; detalle: string; nombres: string[] }>();
  for (const p of carpeta.personas) {
    const clave = `${p.estado}|${p.detalle}`;
    const grupo = grupos.get(clave) ?? { estado: p.estado, detalle: p.detalle, nombres: [] };
    grupo.nombres.push(p.nombre);
    grupos.set(clave, grupo);
  }
  const ordenados = [...grupos.values()].sort((a, b) => URGENCIA.indexOf(a.estado) - URGENCIA.indexOf(b.estado));
  const personas = carpeta.personas.length;
  return (
    <>
      <p className="mt-0.5 text-15 text-texto-suave">
        {carpeta.archivos} {carpeta.archivos === 1 ? "archivo" : "archivos"} de {personas === 1 ? "una persona" : `${personas} personas`}.
        {carpeta.sinAsignar > 0 && ` ${carpeta.sinAsignar === 1 ? "Uno no supe de quién es" : `${carpeta.sinAsignar} no supe de quién son`}.`}
      </p>
      <ul className="mt-2 space-y-2.5">
        {ordenados.map((grupo) => (
          <li key={`${grupo.estado}|${grupo.detalle}`}>
            <EtiquetaDeEstado estado={grupo.estado} varios={grupo.nombres.length > 1} />
            <ul className="mt-1 text-15 font-medium text-texto">
              {grupo.nombres.map((nombre) => (
                <li key={nombre}>{nombre}</li>
              ))}
            </ul>
            <p className="text-15 text-texto-suave">
              {grupo.nombres.length > 1 && grupo.detalle.startsWith("Trae ") ? `Cada uno ${grupo.detalle.charAt(0).toLowerCase()}${grupo.detalle.slice(1)}` : grupo.detalle}
              {grupo.estado === "nuevo" && ` Si ${grupo.nombres.length > 1 ? "son" : "es"} de su gente, se ${grupo.nombres.length > 1 ? "pueden" : "puede"} agregar desde el avance de la carpeta.`}
            </p>
          </li>
        ))}
      </ul>
      {carpeta.accion && <Accion {...carpeta.accion} alIr={alIr} />}
    </>
  );
}
