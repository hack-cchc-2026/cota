"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { boton, cx } from "@/app/_ui/estilos";

export type ParaMarcar = {
  id: string;
  nombre: string;
  detalle: string;
  bloqueado: boolean;
  /** Si ese día tiene una ausencia justificada, hasta cuándo. */
  ausencia: string | null;
};

const marcablesDe = (personas: ParaMarcar[]) => personas.filter(({ bloqueado }) => !bloqueado).map(({ id }) => id);

function usarMarcas(iniciales: string[]) {
  const [vinieron, setVinieron] = useState<ReadonlySet<string>>(new Set(iniciales));
  const alternar = (id: string) =>
    setVinieron((antes) => {
      const ahora = new Set(antes);
      if (!ahora.delete(id)) ahora.add(id);
      return ahora;
    });
  // Marcar en bloque solo toca a quienes faltan; con todos marcados, los desmarca.
  const enBloque = (ids: string[]) =>
    setVinieron((antes) => {
      const ahora = new Set(antes);
      const todos = ids.every((id) => ahora.has(id));
      for (const id of ids) todos ? ahora.delete(id) : ahora.add(id);
      return ahora;
    });
  return { vinieron, alternar, enBloque };
}

/** El conteo de un grupo y el botón que marca a los que faltan. */
function Cuenta({ personas, vinieron, enBloque }: { personas: ParaMarcar[]; vinieron: ReadonlySet<string>; enBloque: (ids: string[]) => void }) {
  // A quien está ausente no se le espera: cuenta solo si lo marcan.
  const ausentes = new Set(personas.flatMap(({ id, ausencia }) => (ausencia ? [id] : [])));
  const marcables = marcablesDe(personas).filter((id) => !ausentes.has(id) || vinieron.has(id));
  const esperados = marcables.filter((id) => !ausentes.has(id));
  const marcados = marcables.filter((id) => vinieron.has(id)).length;
  const faltan = marcables.length - marcados;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <p className="text-texto-suave">
        <span className="text-19 font-medium text-texto tabular-nums">
          {marcados} de {marcables.length}
        </span>{" "}
        presentes
      </p>
      {esperados.length > 1 && (
        <button type="button" className={boton("secundario", "chico")} onClick={() => enBloque(esperados)}>
          {faltan === 0 ? "Desmarcar a todos" : marcados === 0 ? "Marcar a todos" : `Marcar a los ${faltan} que faltan`}
        </button>
      )}
    </div>
  );
}

/** Cada persona es una casilla de verdad (`vino-<id>`): el formulario se envía igual que siempre. */
function Lista({ personas, vinieron, alternar }: { personas: ParaMarcar[]; vinieron: ReadonlySet<string>; alternar: (id: string) => void }) {
  return (
    <ul className="grid gap-2 @2xl:grid-cols-2">
      {personas.map(({ id, nombre, detalle, bloqueado, ausencia }) => {
        const vino = vinieron.has(id);
        return (
          <li key={id}>
            <label
              className={cx(
                "flex min-h-16 items-center gap-3.5 rounded-fila border px-4 py-2.5 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primario",
                bloqueado
                  ? "border-borde bg-hundido text-texto-suave"
                  : vino
                    ? "cursor-pointer border-primario bg-primario-suave"
                    : "cursor-pointer border-borde-fuerte bg-superficie hover:border-texto-tenue",
              )}
            >
              <input
                type="checkbox"
                name={`vino-${id}`}
                value="si"
                checked={vino}
                disabled={bloqueado}
                onChange={() => alternar(id)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cx(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
                  vino ? "border-primario bg-primario text-sobre-primario" : "border-borde-fuerte",
                )}
              >
                {vino && <Check size={16} strokeWidth={2.5} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{nombre}</span>
                <span className="block text-13 text-texto-suave">{detalle}</span>
                {ausencia && <span className="block text-13 font-medium">{ausencia}</span>}
              </span>
              {vino && <span className="text-13 font-medium text-primario">Vino</span>}
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** Las personas de una ficha, para marcar con un toque quién vino. */
export function Marcar({ personas, yaMarcados = [] }: { personas: ParaMarcar[]; yaMarcados?: string[] }) {
  const { vinieron, alternar, enBloque } = usarMarcas(yaMarcados);
  return (
    <div className="space-y-3">
      <Cuenta personas={personas} vinieron={vinieron} enBloque={enBloque} />
      <Lista personas={personas} vinieron={vinieron} alternar={alternar} />
    </div>
  );
}

const TARJETA = "rounded-bloque border border-borde bg-superficie";

/**
 * La ficha abierta: se marca a quienes vinieron y se cierra. Cerrar no tiene vuelta, así que
 * antes se muestra a quiénes se va a declarar. El botón del diálogo envía el formulario `ficha`.
 */
export function Declarar({
  formulario,
  dia,
  habilitados,
  sinIngreso,
  esHoy,
}: {
  formulario: string;
  /** «sábado 19 de diciembre». */
  dia: string;
  habilitados: ParaMarcar[];
  sinIngreso: ParaMarcar[];
  esHoy: boolean;
}) {
  const { vinieron, alternar, enBloque } = usarMarcas([]);
  const [confirmando, setConfirmando] = useState(false);
  const todas = [...habilitados, ...sinIngreso];
  const presentes = todas.filter(({ id }) => vinieron.has(id));
  const sinPermiso = sinIngreso.filter(({ id }) => vinieron.has(id));

  return (
    <div className="grid gap-4">
      <section aria-labelledby="pueden" className={cx(TARJETA, "@container p-5")}>
        <h2 id="pueden" className="text-16 font-medium">
          {esHoy ? "¿Quién vino hoy?" : "¿Quién vino ese día?"}
        </h2>
        {habilitados.length === 0 ? (
          <p className="mt-1 text-texto-suave">Todavía nadie de tu gente tiene el ingreso aprobado en esta obra.</p>
        ) : (
          <div className="mt-3 space-y-3">
            <Cuenta personas={habilitados} vinieron={vinieron} enBloque={enBloque} />
            <Lista personas={habilitados} vinieron={vinieron} alternar={alternar} />
          </div>
        )}
      </section>

      {sinIngreso.length > 0 && (
        <details className={cx(TARJETA, "group @container")} open={sinPermiso.length > 0 || undefined}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-2.5 px-5 text-16 font-medium [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-mal" />
            Sin ingreso aprobado
            <span className="text-13 font-normal text-texto-tenue tabular-nums">{sinIngreso.length}</span>
            <span className="ml-auto text-15 font-normal text-primario group-open:hidden">Mostrar</span>
            <span className="ml-auto hidden text-15 font-normal text-primario group-open:inline">Ocultar</span>
          </summary>
          <div className="space-y-3 px-5 pb-5">
            <p className="max-w-[72ch] text-15 text-texto-suave">
              Todavía no pueden entrar a la obra. Si alguno vino igual, decláralo: la ficha dice lo que pasó. El agente lo
              observa cuando la cruza con la asistencia de la constructora.
            </p>
            <Lista personas={sinIngreso} vinieron={vinieron} alternar={alternar} />
          </div>
        </details>
      )}

      <div className={cx(TARJETA, "sticky bottom-4 z-10 md:max-xl:bottom-20 flex items-center justify-between gap-x-4 px-5 py-3.5 shadow-flota")}>
        <p>
          <span className="text-19 font-medium tabular-nums">{presentes.length}</span>{" "}
          <span className="text-texto-suave">{presentes.length === 1 ? "persona marcada" : "personas marcadas"}</span>
          {sinPermiso.length > 0 && (
            <span className="ml-2 text-13 text-mal">
              {sinPermiso.length === 1 ? "1 sin ingreso aprobado" : `${sinPermiso.length} sin ingreso aprobado`}
            </span>
          )}
        </p>
        <button type="button" className={boton("principal", "grande")} onClick={() => setConfirmando(true)}>
          Cerrar la ficha
        </button>
      </div>

      <Dialog.Root open={confirmando} onOpenChange={setConfirmando}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-30 bg-velo transition-opacity duration-200 ease-salida data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-40 max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-grande bg-superficie p-6 shadow-flota transition-[opacity,scale] duration-200 ease-salida data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <div className="flex items-start justify-between gap-4">
              <Dialog.Title className="text-19 font-medium">Cerrar la ficha del {dia}</Dialog.Title>
              <Dialog.Close
                aria-label="Cerrar"
                className="-mt-2 -mr-2 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-texto-suave hover:bg-hundido hover:text-texto"
              >
                <X size={20} strokeWidth={1.75} aria-hidden />
              </Dialog.Close>
            </div>
            <Dialog.Description className="mt-1.5 text-texto-suave">
              {presentes.length === 0
                ? "No marcaste a nadie: vas a declarar que ese día no vino nadie de tu gente."
                : `Vas a declarar que ${presentes.length === 1 ? "vino 1 persona" : `vinieron ${presentes.length} personas`}.`}
            </Dialog.Description>
            {presentes.length > 0 && (
              <ul className="mt-4 max-h-56 space-y-1.5 overflow-y-auto rounded-fila bg-hundido px-4 py-3">
                {presentes.map(({ id, nombre, ausencia }) => (
                  <li key={id} className="flex items-center justify-between gap-3">
                    <span className="truncate">{nombre}</span>
                    {ausencia && <span className="shrink-0 text-13 text-ojo">Con ausencia justificada</span>}
                    {sinPermiso.some((persona) => persona.id === id) && (
                      <span className="shrink-0 text-13 text-mal">Sin ingreso aprobado</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-15 text-texto-suave">
              Una ficha cerrada no se vuelve a abrir. Si te equivocas, después se puede corregir escribiendo el motivo.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                form={formulario}
                name={presentes.length === 0 ? "sinNadie" : undefined}
                value={presentes.length === 0 ? "si" : undefined}
                className={boton("principal")}
              >
                {presentes.length === 0 ? "Cerrar la ficha sin nadie" : "Cerrar la ficha"}
              </button>
              <Dialog.Close className={boton("fantasma")}>Volver a revisar</Dialog.Close>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
