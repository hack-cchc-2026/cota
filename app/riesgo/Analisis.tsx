"use client";

import { Check, ChevronDown, ExternalLink, Minus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cx, enlace } from "@/app/_ui/estilos";
import { fechaCorta } from "@/app/_ui/formato";
import type { FuenteRevisada, RevisionDeFuentes, SentenciaNueva } from "@/lib/fuentes/tipos";
// Directo del archivo: el índice de reglas trae código que solo corre en el servidor.
import { analizarRetencion, type Criterio, type HechosDelMes } from "@/lib/reglas/analisis-de-retencion";
import { Plata } from "./Plata";

const ESTADO = {
  cumple: { icono: Check, color: "bg-bien-suave text-bien", nombre: "Se cumple" },
  no_cumple: { icono: X, color: "bg-mal-suave text-mal", nombre: "No se cumple" },
  por_revisar: { icono: Minus, color: "bg-ojo-suave text-ojo", nombre: "Por revisar" },
} as const;

const LEIDO: Record<FuenteRevisada["leido"], string> = {
  texto_vigente: "Texto vigente en LeyChile",
  fallo_completo: "Fallo leído completo",
  resumen_oficial: "Extracto del Poder Judicial",
  prensa: "Extracto en prensa jurídica",
};

const dia = (fecha: string) => fechaCorta(new Date(`${fecha}T00:00:00Z`));

/**
 * Si se puede retener, en siete criterios. A la vista van el resultado y un dato por criterio; la
 * explicación y las fuentes, solo al abrirlo.
 */
export function Analisis({
  nombre,
  hechos,
  revision,
  porPagar,
  cambiarPorPagar,
  accion,
}: {
  nombre: string;
  hechos: HechosDelMes;
  revision: RevisionDeFuentes;
  porPagar: number | null;
  cambiarPorPagar: (valor: number | null) => void;
  accion: ReactNode;
}) {
  const [infraccionDeLaDT, setInfraccion] = useState(false);
  const analisis = analizarRetencion(hechos, { porPagar, infraccionDeLaDT });
  const cumplidos = analisis.criterios.filter(({ estado }) => estado === "cumple").length;

  return (
    <section aria-labelledby="resultado" className="rounded-bloque border border-borde bg-superficie p-5 @3xl:p-7">
      <p className="text-15 text-texto-suave">{nombre}</p>
      <div aria-live="polite">
        <h2 id="resultado" className="mt-1 max-w-[28ch] text-28 font-medium text-balance @3xl:text-34">
          {analisis.titulo}
        </h2>
        <p className="mt-2 max-w-[68ch] text-16 text-texto-suave">{analisis.que}</p>
      </div>
      {accion && <div className="mt-5">{accion}</div>}

      <div className="mt-7 flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="text-19 font-medium">Criterios</h3>
        <p className="text-15 text-texto-suave">
          Se cumplen {cumplidos} de {analisis.criterios.length}
        </p>
      </div>
      {/* Primero lo que falta resolver; lo que ya se cumple, junto y al final. */}
      <ul className="mt-2 border-b border-borde">
        {analisis.criterios.toSorted((a, b) => Number(a.estado === "cumple") - Number(b.estado === "cumple")).map((criterio) => (
          <Fila
            key={criterio.clave}
            criterio={criterio}
            fuentes={revision.fuentes.filter(({ criterios }) => criterios.includes(criterio.clave))}
            nuevas={revision.nuevas.filter((s) => s.criterio === criterio.clave)}
          >
            {criterio.clave === "saldo" && (
              <div className="max-w-xs">
                <Plata
                  nombre="Lo que falta pagarle al contratista"
                  valor={porPagar}
                  cambiar={cambiarPorPagar}
                  alVaciar={() => cambiarPorPagar(null)}
                />
              </div>
            )}
            {criterio.clave === "acreditacion" && (
              <label className="flex min-h-10 max-w-[60ch] cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={infraccionDeLaDT}
                  onChange={(e) => setInfraccion(e.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-primario"
                />
                La Dirección del Trabajo me informó una infracción por sueldos, cotizaciones o indemnizaciones
              </label>
            )}
            {criterio.clave === "destino" && (
              <ol className="max-w-[72ch] list-decimal space-y-1 pl-5">
                {analisis.pasos.map((paso) => (
                  <li key={paso}>{paso}</li>
                ))}
              </ol>
            )}
          </Fila>
        ))}
      </ul>
      <p className="mt-3 text-13 text-texto-suave">{comoSeReviso(revision)}</p>
    </section>
  );
}

function comoSeReviso({ leyes, sentencias, fuentes }: RevisionDeFuentes): string {
  const ultima = fuentes.reduce((mayor, { revisadaEl }) => (revisadaEl > mayor ? revisadaEl : mayor), "");
  const parte = (que: string, estado: RevisionDeFuentes["leyes"]) =>
    estado === "al_dia"
      ? `${que}: revisión automática de hoy.`
      : `${que}: copia revisada el ${dia(ultima)}${estado === "sin_respuesta" ? "; hoy la consulta no respondió" : ""}.`;
  const confirmar = fuentes.some(({ confirmada }) => !confirmada) ? " Falta que el abogado las confirme." : "";
  return leyes === "sin_conectar" && sentencias === "sin_conectar"
    ? `Ley y sentencias revisadas el ${dia(ultima)}.${confirmar}`
    : `${parte("Ley", leyes)} ${parte("Sentencias", sentencias)}${confirmar}`;
}

function Fila({
  criterio,
  fuentes,
  nuevas,
  children,
}: {
  criterio: Criterio;
  fuentes: FuenteRevisada[];
  nuevas: SentenciaNueva[];
  children: ReactNode;
}) {
  const { icono: Icono, color, nombre } = ESTADO[criterio.estado];
  const normas = fuentes.filter(({ clase }) => clase !== "sentencia");
  const sentencias = fuentes.filter(({ clase }) => clase === "sentencia");
  const cambio = fuentes.some(({ revision }) => revision === "cambio");
  return (
    <li className="border-t border-borde">
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 rounded-fila py-3 hover:bg-realce [&::-webkit-details-marker]:hidden">
          <span className={cx("grid size-8 shrink-0 place-items-center rounded-full", color)}>
            <Icono size={18} strokeWidth={2.25} aria-hidden />
            <span className="sr-only">{nombre}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{criterio.nombre}</span>
            <span className="block text-15 text-texto-suave">
              {criterio.dato}
              {cambio && " El texto de la ley cambió: revísalo."}
              {nuevas.length > 0 && " Hay sentencias nuevas."}
            </span>
          </span>
          <span className="hidden shrink-0 text-15 text-texto-suave @2xl:inline">{nombre}</span>
          <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <div className="grid gap-5 pt-1 pb-6 @2xl:pl-12">
          <p className="max-w-[68ch]">{criterio.analisis}</p>
          {children}
          {criterio.hechos.length > 0 && (
            <Bloque titulo="Lo que muestran los papeles">
              <ul className="max-w-[72ch] list-disc space-y-1 pl-5">
                {criterio.hechos.map((hecho) => (
                  <li key={hecho}>{hecho}</li>
                ))}
              </ul>
            </Bloque>
          )}
          {normas.length > 0 && (
            <Bloque titulo="Qué dice la ley">
              {normas.map((fuente) => (
                <Referencia key={fuente.clave} fuente={fuente} />
              ))}
            </Bloque>
          )}
          {sentencias.length > 0 && (
            <Bloque titulo="Qué han dicho los tribunales">
              {sentencias.map((fuente) => (
                <Referencia key={fuente.clave} fuente={fuente} />
              ))}
            </Bloque>
          )}
          {nuevas.length > 0 && (
            <Bloque titulo="Sentencias nuevas, sin revisar">
              <p className="text-15 text-texto-suave">No cambian el resultado hasta que el abogado las lea.</p>
              {nuevas.map((sentencia) => (
                <div key={`${sentencia.tribunal} ${sentencia.rol}`} className="rounded-fila bg-hundido px-4 py-3">
                  <Enlace href={sentencia.enlace}>
                    {sentencia.tribunal}, rol {sentencia.rol}
                  </Enlace>
                  <p className="mt-1">{sentencia.resumen}</p>
                  <p className="mt-1 text-13 text-texto-suave">{dia(sentencia.fecha)}</p>
                </div>
              ))}
            </Bloque>
          )}
        </div>
      </details>
    </li>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-13 font-medium text-texto-suave">{titulo}</h4>
      <div className="mt-2 grid gap-2">{children}</div>
    </div>
  );
}

function Enlace({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cx(enlace, "font-medium")}>
      {children}
      <ExternalLink size={14} strokeWidth={1.75} aria-hidden className="ml-1 inline align-[-2px]" />
      <span className="sr-only"> (se abre en otra pestaña)</span>
    </a>
  );
}

function Referencia({ fuente }: { fuente: FuenteRevisada }) {
  return (
    <div className="max-w-[76ch] rounded-fila bg-hundido px-4 py-3">
      <Enlace href={fuente.enlace}>{fuente.nombre}</Enlace>
      <p className="mt-1">{fuente.dice}</p>
      {fuente.cita && <blockquote className="mt-2 border-l-2 border-borde-fuerte pl-3 text-15 text-texto-suave">&quot;{fuente.cita}&quot;</blockquote>}
      <p className="mt-2 text-13 text-texto-suave">
        {fuente.fecha && `Del ${dia(fuente.fecha)}. `}
        {LEIDO[fuente.leido]}
        {fuente.revision === "al_dia" ? ", comprobado hoy." : `, revisado el ${dia(fuente.revisadaEl)}.`}
        {fuente.revision === "cambio" && <span className="font-medium text-mal"> El texto vigente ya no dice esto: hay que volver a leerlo.</span>}
      </p>
    </div>
  );
}
