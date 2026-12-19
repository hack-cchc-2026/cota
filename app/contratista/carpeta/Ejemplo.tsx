"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { boton, cx } from "@/app/_ui/estilos";
import { Iniciales } from "@/app/_ui/Tarjeta";
import { Veredicto } from "@/app/_ui/Veredicto";
import { ARCHIVOS, TRABAJADORES, type ArchivoLeido, type TrabajadorLeido } from "./carpetaDeEjemplo";
import { BARRA, COLOR, TARJETA } from "./estilo";

const POR_ARCHIVO = 520;
const SELECTOR =
  "h-8 w-44 max-w-full cursor-pointer rounded-full border border-borde bg-superficie px-2.5 text-13 text-texto-suave hover:border-borde-fuerte hover:text-texto";

const una = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);
const primerNombre = (trabajador: TrabajadorLeido) => trabajador.nombre.split(" ").slice(0, 2).join(" ");

type Etapa = "leyendo" | "listo";

/**
 * Simulado: lo que hace el agente con una carpeta, sobre una carpeta inventada. Lee archivo
 * por archivo y al final muestra lo que entendió, por trabajador. Nada de lo que se cambia
 * aquí se guarda.
 */
export function Ejemplo() {
  const [etapa, setEtapa] = useState<Etapa>("leyendo");
  const [leidos, setLeidos] = useState(0);
  const [archivos, setArchivos] = useState(ARCHIVOS);
  const [agregados, setAgregados] = useState<string[]>([]);
  const [revisando, setRevisando] = useState<string[]>([]);
  const [correccion, setCorreccion] = useState<string | null>(null);

  useEffect(() => {
    if (etapa !== "leyendo") return;
    if (leidos >= ARCHIVOS.length) {
      const fin = setTimeout(() => setEtapa("listo"), 700);
      return () => clearTimeout(fin);
    }
    const paso = setTimeout(() => setLeidos((n) => n + 1), POR_ARCHIVO);
    return () => clearTimeout(paso);
  }, [etapa, leidos]);

  const nombreDe = (id: string | null) => {
    const trabajador = TRABAJADORES.find((uno) => uno.id === id);
    return trabajador ? primerNombre(trabajador) : null;
  };

  const cambiar = (archivo: ArchivoLeido, destino: string | null) => {
    if (destino === archivo.de) return;
    setArchivos((todos) => todos.map((uno) => (uno.nombre === archivo.nombre ? { ...uno, de: destino } : uno)));
    setRevisando((ids) => [...new Set([...ids, archivo.de, destino].filter((id): id is string => id !== null))]);
    const hacia = nombreDe(destino);
    setCorreccion(
      `${archivo.nombre} ahora ${hacia ? `es de ${hacia}` : "no es de nadie de esta obra"}. Lo guardé como criterio de esta obra: la próxima vez que llegue un archivo parecido, lo asigno igual.`,
    );
  };

  const selector = (archivo: ArchivoLeido) => (
    <select
      aria-label={`De quién es ${archivo.nombre}`}
      value={archivo.de ?? ""}
      onChange={(evento) => cambiar(archivo, evento.target.value || null)}
      className={SELECTOR}
    >
      {TRABAJADORES.map((trabajador) => (
        <option key={trabajador.id} value={trabajador.id}>
          {archivo.de === trabajador.id ? `De ${primerNombre(trabajador)}` : `Es de ${primerNombre(trabajador)}`}
        </option>
      ))}
      <option value="">{archivo.de === null ? "Sin asignar" : "No es de nadie de esta obra"}</option>
    </select>
  );

  if (etapa === "leyendo") {
    const total = ARCHIVOS.length;
    const enCurso = ARCHIVOS[leidos];
    return (
      <section aria-labelledby="leyendo" className={cx(TARJETA, "mt-4 px-5 py-5")}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="leyendo" className="text-19 font-medium">
            {leidos < total ? "Estoy leyendo la carpeta" : "Terminé de leer"}
          </h2>
          <p className="text-15 text-texto-suave tabular-nums">
            {leidos} de {total} archivos
          </p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-hundido" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={leidos}>
          <div className="h-full rounded-full bg-primario transition-[width] duration-300 ease-out" style={{ width: `${(leidos / total) * 100}%` }} />
        </div>
        <ol aria-live="polite" className="mt-4 font-mono text-13">
          {enCurso && (
            <li className="flex items-center gap-2.5 border-b border-borde py-2">
              <span aria-hidden className="size-3 shrink-0 animate-spin rounded-full border-[1.5px] border-primario border-r-transparent" />
              <span>Leyendo {enCurso.nombre}…</span>
            </li>
          )}
          {ARCHIVOS.slice(0, leidos)
            .reverse()
            .map((archivo) => (
              <li key={archivo.nombre} className="flex gap-2.5 border-b border-borde py-2 last:border-b-0">
                <Check aria-hidden size={14} strokeWidth={2.25} className={cx("mt-0.5 shrink-0", archivo.de ? "text-bien" : "text-ojo")} />
                <span className="min-w-0">
                  <span className="text-texto-suave">{archivo.nombre}</span> <span className="font-sans text-15 text-texto">{archivo.leido}</span>
                </span>
              </li>
            ))}
        </ol>
      </section>
    );
  }

  const enLista = TRABAJADORES.filter(({ id, enLista: ya }) => ya || agregados.includes(id));
  const nuevos = TRABAJADORES.filter(({ id, enLista: ya }) => !ya && !agregados.includes(id));
  const sinDueno = archivos.filter(({ de }) => de === null);
  const con = (veredicto: TrabajadorLeido["veredicto"]) => enLista.filter((uno) => uno.veredicto === veredicto).length;

  const tarjeta = (trabajador: TrabajadorLeido) => {
    const suyos = archivos.filter(({ de }) => de === trabajador.id);
    const esNuevo = !trabajador.enLista && !agregados.includes(trabajador.id);
    return (
      <article key={trabajador.id} className={cx(TARJETA, BARRA, esNuevo ? "before:bg-borde-fuerte" : COLOR[trabajador.veredicto], "px-5 py-4")}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 items-center gap-3">
            <Iniciales nombre={trabajador.nombre} />
            <div className="min-w-0">
              <h3 className="font-medium text-pretty">{trabajador.nombre}</h3>
              <p className="text-13 text-texto-suave tabular-nums">{trabajador.rut}</p>
            </div>
          </div>
          <Veredicto estado={trabajador.veredicto} enRevision={revisando.includes(trabajador.id)} className="text-15" />
        </div>
        <p className="mt-3 text-15 text-pretty">
          {trabajador.resumen[0]} <span className="text-texto-suave">{trabajador.resumen[1]}</span>
        </p>
        {revisando.includes(trabajador.id) && (
          <p className="mt-1 text-13 text-texto-suave">Cambiaste uno de sus archivos: lo vuelvo a revisar con ese cambio.</p>
        )}

        <ul className="mt-3 border-t border-borde">
          {suyos.map((archivo) => (
            <li key={archivo.nombre} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borde py-2.5 last:border-b-0 last:pb-0">
              <span aria-hidden className={cx("size-2 shrink-0 rounded-full", archivo.problema ? "bg-mal" : "bg-bien")} />
              <span className="min-w-0 flex-1 basis-52">
                <span className="block text-15">{archivo.papel}</span>
                <span className="block text-13 text-texto-suave">
                  {archivo.problema && <span className="font-medium text-texto">{archivo.problema}. </span>}
                  <span className="font-mono">{archivo.nombre}</span>
                </span>
              </span>
              {selector(archivo)}
            </li>
          ))}
          {trabajador.faltan.map((papel) => (
            <li key={papel} className="flex items-center gap-3 border-b border-borde py-2.5 last:border-b-0 last:pb-0">
              <span aria-hidden className="size-2 shrink-0 rounded-full border-[1.5px] border-ojo" />
              <span className="text-15">
                <span className="font-medium">Falta:</span> {papel}
              </span>
            </li>
          ))}
        </ul>

        {esNuevo && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <p className="text-13 text-texto-suave">No estaba en tu lista de trabajadores.</p>
            <button type="button" onClick={() => setAgregados((ids) => [...ids, trabajador.id])} className={boton("principal", "chico")}>
              Agregar a mi gente
            </button>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="mt-4">
      <section aria-labelledby="entendi" className={cx(TARJETA, BARRA, "px-5 py-4 before:bg-primario")}>
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-80">
            <h2 id="entendi" className="text-19 font-medium">
              Esto fue lo que entendí
            </h2>
            <p className="mt-1 max-w-[72ch] text-16 text-pretty">
              Leí {una(archivos.length, "archivo", "archivos")}. De tu gente, {una(con("apto"), "persona queda apta", "personas quedan aptas")},{" "}
              {una(con("observado"), "observada", "observadas")} y {una(con("no_apto"), "no apta", "no aptas")} para ingresar a la obra.
              {nuevos.length > 0 && ` ${una(nuevos.length, "persona no estaba", "personas no estaban")} en tu lista.`}
              {sinDueno.length > 0 && ` De ${una(sinDueno.length, "archivo", "archivos")} no supe de quién ${sinDueno.length === 1 ? "es" : "son"}.`}
            </p>
            <p className="mt-1 text-13 text-texto-suave">Si asigné mal un archivo, cámbialo ahí mismo. El ingreso lo aprueba la constructora.</p>
          </div>
          <Link href="/contratista/carpeta" className={boton("secundario", "chico")}>
            Cargar una carpeta mía
          </Link>
        </div>
      </section>

      {correccion && (
        <p role="status" className="mt-3 flex gap-3 rounded-bloque bg-bien-suave px-4 py-3 text-15">
          <span aria-hidden className="mt-[0.5em] size-2 shrink-0 rounded-full bg-bien" />
          <span className="max-w-[80ch]">{correccion}</span>
        </p>
      )}

      <div className="mt-4 grid items-start gap-4 @4xl:grid-cols-2">{enLista.map(tarjeta)}</div>

      {nuevos.length > 0 && (
        <>
          <h2 className="mt-8 text-16 font-medium">No estaban en tu lista</h2>
          <p className="text-15 text-texto-suave">Encontré sus papeles en la carpeta. Si trabajan contigo en esta obra, agrégalos.</p>
          <div className="mt-3 grid items-start gap-4 @4xl:grid-cols-2">{nuevos.map(tarjeta)}</div>
        </>
      )}

      {sinDueno.length > 0 && (
        <section aria-labelledby="sin-dueno" className={cx(TARJETA, "mt-8 px-5 pt-4 pb-2")}>
          <h2 id="sin-dueno" className="text-16 font-medium">
            No supe de quién son <span className="text-13 font-normal text-texto-tenue tabular-nums">{sinDueno.length}</span>
          </h2>
          <p className="text-15 text-texto-suave">Dime de quién es cada uno, o déjalo sin asignar si no corresponde a esta obra.</p>
          <ul className="mt-2">
            {sinDueno.map((archivo) => (
              <li key={archivo.nombre} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-borde py-3">
                <span aria-hidden className="size-2 shrink-0 self-start rounded-full bg-ojo mt-[0.5em]" />
                <span className="min-w-0 flex-1 basis-64">
                  <span className="block font-mono text-13 text-texto-suave">{archivo.nombre}</span>
                  <span className="block text-15 text-pretty">{archivo.duda}</span>
                </span>
                {selector(archivo)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
