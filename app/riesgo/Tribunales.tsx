"use client";

import { ChevronDown, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { cx } from "@/app/_ui/estilos";
import type { BusquedaDeCasos } from "@/lib/fuentes";
import type { CasoConcreto, CasoGuardado, CasoParecido, FuenteRevisada, MotivoDeCostas } from "@/lib/fuentes/tipos";
import { aproximado, JUICIOS } from "@/lib/reglas/no-retener";
import { buscarCasosParecidos } from "./acciones";
import { dia, Enlace, LEIDO, Plegado, Referencia } from "./piezas";

const COSTAS: Record<CasoParecido["costas"], { nombre: string; sello: string }> = {
  hubo_condena: { nombre: "Con costas", sello: "bg-mal-suave" },
  sin_condena: { nombre: "Sin costas", sello: "bg-bien-suave" },
  no_se_lee: { nombre: "Costas: revisar el fallo", sello: "bg-ojo-suave" },
};
const MOTIVO: Record<MotivoDeCostas, string> = {
  perdio_todo: "Perdió todo",
  gano_en_parte: "Nadie perdió todo",
  sin_motivo_plausible: "No tenía una buena razón para discutir",
  con_motivo_plausible: "Tenía una buena razón para discutir",
};

const CRITERIOS = [
  { pregunta: "¿La empresa perdió todo?", respuesta: "Entonces paga las costas. Es la regla general." },
  { pregunta: "¿Tenía una buena razón para discutir?", respuesta: "El tribunal la puede perdonar, pero tiene que explicar por qué." },
  { pregunta: "¿Ganó en una parte?", respuesta: "Lo habitual es que cada uno pague las suyas." },
];

const deQueTipo = ({ cotizaciones, sueldos }: CasoConcreto) =>
  cotizaciones && sueldos ? "sueldos y cotizaciones impagas" : sueldos ? "sueldos impagos" : "cotizaciones impagas";

/**
 * Juicios parecidos al caso que se mira y con qué criterio se cobran las costas. La búsqueda parte
 * sola si la API del Poder Judicial está conectada; los casos ya leídos se ven siempre.
 */
export function Tribunales({
  caso,
  guardados,
  fuentes,
  conectada,
}: {
  caso: CasoConcreto;
  guardados: CasoGuardado[];
  fuentes: FuenteRevisada[];
  conectada: boolean;
}) {
  const { cotizaciones, sueldos, sinCertificado } = caso;
  const clave = JSON.stringify(caso);
  const [busqueda, setBusqueda] = useState<{ clave: string; resultado: BusquedaDeCasos } | null>(null);
  useEffect(() => {
    if (!conectada) return;
    let vigente = true;
    buscarCasosParecidos({ cotizaciones, sueldos, sinCertificado })
      .catch((): BusquedaDeCasos => ({ estado: "sin_respuesta", casos: [] }))
      .then((resultado) => vigente && setBusqueda({ clave, resultado }));
    return () => {
      vigente = false;
    };
  }, [conectada, clave, cotizaciones, sueldos, sinCertificado]);

  const resultado = busqueda?.clave === clave ? busqueda.resultado : null;
  const encontrados = resultado?.casos ?? [];
  const roles = new Set(encontrados.map(({ rol }) => rol.replace(/\D/g, "")));
  const leidos = guardados.filter(({ temas, rol }) => ((cotizaciones && temas.includes("cotizaciones")) || (sueldos && temas.includes("sueldos"))) && !roles.has(rol.replace(/\D/g, "")));
  const normas = fuentes.filter(({ calculo }) => calculo.includes("costas"));

  return (
    <section aria-labelledby="tribunales" className="rounded-bloque border border-borde bg-superficie p-5 @3xl:p-7">
      <h2 id="tribunales" className="text-19 font-medium">
        Juicios parecidos y quién pagó las costas
      </h2>
      <p aria-live="polite" className="mt-1 flex items-start gap-2 text-15 text-texto-suave">
        <Search size={16} strokeWidth={1.75} aria-hidden className={cx("mt-1 shrink-0", conectada && !resultado && "motion-safe:animate-pulse")} />
        {!conectada
          ? "La búsqueda automática en el Poder Judicial todavía no está conectada. Estos son juicios ya leídos."
          : !resultado
            ? `Buscando en el Poder Judicial juicios de subcontratación por ${deQueTipo(caso)}.`
            : resultado.estado === "sin_respuesta"
              ? "El buscador del Poder Judicial no respondió. Estos son juicios ya leídos."
              : encontrados.length === 0
                ? `El Poder Judicial no tiene juicios recientes por ${deQueTipo(caso)} con esas palabras. Estos son juicios ya leídos.`
                : `Juicios recientes de subcontratación por ${deQueTipo(caso)}, buscados hoy en el Poder Judicial. Falta que el abogado los revise.`}
      </p>

      <ul className="mt-4 border-y border-borde">
        {encontrados.map((c) => (
          <Caso key={`${c.tribunal} ${c.rol}`} caso={c} como="Encontrado por el agente, sin revisar" />
        ))}
        {leidos.map((c) => (
          <Caso key={`${c.tribunal} ${c.rol}`} caso={c} como={LEIDO[c.leido]} />
        ))}
      </ul>

      <Plegado titulo="Cómo deciden los tribunales si se pagan costas" liviano>
      <p className="max-w-[72ch] text-15 text-texto-suave">Son los gastos del juicio y del abogado de la otra parte.</p>
      <dl className="mt-3 grid gap-3 @3xl:grid-cols-3">
        {CRITERIOS.map(({ pregunta, respuesta }) => (
          <div key={pregunta} className="rounded-fila bg-hundido px-4 py-3">
            <dt className="font-medium">{pregunta}</dt>
            <dd className="mt-1 text-15 text-texto-suave">{respuesta}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-[76ch]">
        En los juicios por despido hubo condena en costas en {JUICIOS.condenaEnCostas} de cada 100 sentencias. Cuando la hubo, casi siempre pagó la
        empresa: {Math.round(JUICIOS.costasContraLaEmpresa)} de cada 100 veces, y lo habitual fueron {aproximado(JUICIOS.costasDelDemandado)}.
      </p>
      </Plegado>
      <Plegado titulo="Ver la ley y de dónde salen los datos" liviano>
        <div className="grid gap-2">
          {normas.map((fuente) => (
            <Referencia key={fuente.clave} fuente={fuente} />
          ))}
        </div>
        <p className="mt-3 max-w-[72ch] text-13 text-texto-suave">
          Los datos son de 43.565 sentencias por despido entre 2015 y 2025 (Observatorio Judicial, 2026). No separan la subcontratación.
        </p>
      </Plegado>
    </section>
  );
}

function Caso({ caso: c, como }: { caso: CasoParecido; como: string }) {
  const { nombre, sello } = COSTAS[c.costas];
  return (
    <li className="border-b border-borde last:border-b-0">
      <details className="group/caso">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-fila py-2 hover:bg-realce [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 font-medium">
            {c.tribunal}, rol {c.rol}
          </span>
          <span className={cx("inline-flex min-h-6 shrink-0 items-center rounded-full px-2.5 text-13 font-medium", sello)}>{nombre}</span>
          <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/caso:rotate-180" />
        </summary>
        <div className="max-w-[76ch] pb-5">
          <p>{c.que}</p>
          {c.motivos.length > 0 && <p className="mt-1 text-15 text-texto-suave">{c.motivos.map((m) => MOTIVO[m]).join(". ")}.</p>}
          {c.criterio && <blockquote className="mt-2 border-l-2 border-borde-fuerte pl-3 text-15 text-texto-suave">&quot;{c.criterio}&quot;</blockquote>}
          <p className="mt-2 text-13 text-texto-suave">
            {c.fecha && `Del ${dia(c.fecha)}. `}
            {como}. <Enlace href={c.enlace}>Ver la fuente</Enlace>
          </p>
        </div>
      </details>
    </li>
  );
}
