"use client";

import { Check, ChevronDown, Minus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cx } from "@/app/_ui/estilos";
import type { FuenteRevisada, RevisionDeFuentes, SentenciaNueva } from "@/lib/fuentes/tipos";
// Directo del archivo: el índice de reglas trae código que solo corre en el servidor.
import { analizarRetencion, type Criterio, type HechosDelMes } from "@/lib/reglas/analisis-de-retencion";
import { dia, Enlace, Referencia } from "./piezas";
import { conPuntos, Plata } from "./Plata";

const ESTADO = {
  cumple: { icono: Check, color: "bg-bien-suave text-bien", nombre: "Se cumple" },
  no_cumple: { icono: X, color: "bg-mal-suave text-mal", nombre: "No se cumple" },
  por_revisar: { icono: Minus, color: "bg-ojo-suave text-ojo", nombre: "Por revisar" },
} as const;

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
  origenPorPagar,
  accion,
  deuda,
  plata,
}: {
  nombre: string;
  hechos: HechosDelMes;
  revision: RevisionDeFuentes;
  porPagar: number | null;
  cambiarPorPagar: (valor: number | null) => void;
  /** De dónde sale la cifra, si la puso la plataforma. */
  origenPorPagar?: string;
  accion: ReactNode;
  /** Lo que se debe, separado por a quién hay que pagárselo. */
  deuda: { sueldos: number; cotizaciones: number };
  /** Lo que se arriesga y lo que se ahorra. */
  plata: ReactNode;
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
      {plata && <div className="mt-5 grid gap-4">{plata}</div>}
      {CON_PAGO.has(analisis.decision) && <HayQuePagar deuda={deuda} retenido={hechos.aprobada} />}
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
                  ayuda={origenPorPagar}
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
  const ultima = fuentes.filter(({ criterios }) => criterios.length > 0).reduce((mayor, { revisadaEl }) => (revisadaEl > mayor ? revisadaEl : mayor), "");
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

const CON_PAGO = new Set(["retener", "pagar_lo_retenido", "pagar_por_subrogacion", "suspender_pago_por_contrato", "revisar_con_abogado"]);

/** Retener obliga a pagar: a quién, qué y con qué se demuestra. Va a la vista, no dentro de un criterio. */
function HayQuePagar({ deuda, retenido }: { deuda: { sueldos: number; cotizaciones: number }; retenido: boolean }) {
  const filas = [
    {
      que: "Sueldos que falten",
      monto: deuda.sueldos,
      quien: "A cada trabajador, por lo que le deben.",
      como: "Guarda el recibo firmado o la transferencia.",
    },
    {
      que: "Cotizaciones que falten",
      monto: deuda.cotizaciones,
      quien: "A la AFP, la salud, el seguro de cesantía y la mutual de cada trabajador.",
      como: "Guarda la planilla pagada.",
    },
  ];
  return (
    <div className="mt-5 rounded-fila border border-borde-fuerte p-4 @3xl:p-5">
      <h3 className="text-16 font-medium">{retenido ? "Ya retuviste: ahora hay que pagar" : "Si retienes, tienes que pagar con esa plata"}</h3>
      <p className="mt-1 max-w-[72ch] text-texto-suave">
        La retención no es para la constructora. La ley obliga a usarla para pagar los sueldos y las cotizaciones que debe el contratista.
      </p>
      <ul className="mt-3 grid gap-x-8 gap-y-3 @3xl:grid-cols-2">
        {filas.map(({ que, monto, quien, como }) => (
          <li key={que} className="border-t border-borde pt-3">
            <p className="flex flex-wrap justify-between gap-x-4 font-medium">
              {que}
              <span className="tabular-nums">{monto > 0 ? conPuntos(monto) : "Sin monto en los papeles"}</span>
            </p>
            <p className="mt-0.5 text-15">{quien}</p>
            <p className="text-15 text-texto-suave">{como}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[76ch] text-15 text-texto-suave">
        {deuda.sueldos === 0 && deuda.cotizaciones > 0 && "El certificado no separa la deuda: confirma con la planilla si una parte son sueldos. "}
        Si retienes y no pagas, pierdes la ventaja de haber retenido: respondes junto con el contratista, y no después de él.
      </p>
    </div>
  );
}
