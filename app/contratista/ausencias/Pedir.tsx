"use client";

import { useState, useTransition } from "react";
import { areaDeTexto, boton, campo, cx, rotulo } from "@/app/_ui/estilos";
import { Aviso } from "@/app/_ui/Pagina";
import type { DatosDeAusencia } from "@/lib/reglas/ausencia";
import { pedirComprobante } from "./acciones";

const CLASES = [
  ["permiso", "Permiso", "Va a faltar y lo conversaron antes."],
  ["vacaciones", "Vacaciones", "Acordaron los días."],
  ["falta", "Justificar una falta", "Ya faltó y te explicó por qué."],
  ["licencia", "Licencia médica", "Solo el folio y las fechas."],
] as const;

const VACIO: DatosDeAusencia = { clase: "permiso", desde: "", hasta: "", conGoce: null, motivo: "", detalle: "", folio: "" };

/** Lo que el contratista conversó con su trabajador. Si falta algo, el agente lo dice aquí mismo, sin borrar nada. */
export function Pedir({ gente, motivos, elegida }: { gente: { id: string; nombre: string; obra: string }[]; motivos: readonly string[]; elegida?: string }) {
  const [persona, setPersona] = useState(elegida ?? "");
  const [datos, setDatos] = useState(VACIO);
  const [falta, setFalta] = useState<string[]>([]);
  const [esperando, empezar] = useTransition();
  const poner = (cambio: Partial<DatosDeAusencia>) => setDatos((antes) => ({ ...antes, ...cambio }));
  const conMotivo = datos.clase === "permiso" || datos.clase === "falta";

  return (
    <form
      // Con `action`, el navegador vacía las listas al terminar y parecería que se perdió lo elegido.
      onSubmit={(evento) => {
        evento.preventDefault();
        empezar(async () => {
          const respuesta = await pedirComprobante(persona, datos);
          setFalta(respuesta?.falta ?? []);
        });
      }}
      className="grid gap-5 pt-2 pb-4"
    >
      <fieldset>
        <legend className={rotulo}>Qué quieres registrar</legend>
        <div className="mt-1.5 grid gap-2 @lg:grid-cols-2 @4xl:grid-cols-4">
          {CLASES.map(([clase, nombre, detalle]) => (
            <label
              key={clase}
              className={cx(
                "cursor-pointer rounded-fila border px-3.5 py-2.5 has-focus-visible:outline-2",
                datos.clase === clase ? "border-primario bg-primario-suave" : "border-borde-fuerte hover:bg-hundido",
              )}
            >
              <input type="radio" name="clase" value={clase} checked={datos.clase === clase} onChange={() => poner({ clase })} className="sr-only" />
              <span className="block text-15 font-medium">{nombre}</span>
              <span className="block text-13 text-texto-suave">{detalle}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 @xl:grid-cols-3">
        <label className={rotulo}>
          Quién
          <select required value={persona} onChange={(e) => setPersona(e.target.value)} className={campo}>
            <option value="">Elige a la persona</option>
            {gente.map(({ id, nombre, obra }) => (
              <option key={id} value={id}>
                {nombre} · {obra}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Primer día
          <input
            type="date"
            required
            value={datos.desde}
            onChange={(e) => poner({ desde: e.target.value, ...(!datos.hasta || datos.hasta === datos.desde ? { hasta: e.target.value } : {}) })}
            className={campo}
          />
        </label>
        <label className={rotulo}>
          Último día
          <input type="date" required min={datos.desde || undefined} value={datos.hasta} onChange={(e) => poner({ hasta: e.target.value })} className={campo} />
        </label>
      </div>

      {conMotivo && (
        <>
          <div className="grid gap-5 @xl:grid-cols-3">
            <label className={rotulo}>
              Motivo
              <select required value={datos.motivo} onChange={(e) => poner({ motivo: e.target.value })} className={campo}>
                <option value="">Elige el motivo</option>
                {motivos.map((motivo) => (
                  <option key={motivo}>{motivo}</option>
                ))}
              </select>
            </label>
            <label className={rotulo}>
              ¿Esos días se pagan?
              <select
                required
                value={datos.conGoce === null ? "" : datos.conGoce ? "si" : "no"}
                onChange={(e) => poner({ conGoce: e.target.value === "" ? null : e.target.value === "si" })}
                className={campo}
              >
                <option value="">Lo decides tú</option>
                <option value="si">Sí, se pagan</option>
                <option value="no">No se pagan</option>
              </select>
            </label>
          </div>
          <label className={rotulo}>
            {datos.clase === "falta" ? "Qué pasó, como te lo contó" : "Para qué lo pidió, como te lo contó"}
            <textarea
              required
              rows={2}
              maxLength={400}
              value={datos.detalle}
              onChange={(e) => poner({ detalle: e.target.value })}
              placeholder="Por ejemplo: tiene que renovar su carnet en la mañana y no alcanza a volver"
              className={areaDeTexto}
            />
            <span className="mt-1 block text-13 font-normal text-texto-suave">
              Va en el comprobante tal como lo escribas. No pongas enfermedades ni diagnósticos.
            </span>
          </label>
        </>
      )}
      {datos.clase === "licencia" && (
        <label className={cx(rotulo, "max-w-sm")}>
          Folio de la licencia
          <input required value={datos.folio} maxLength={40} onChange={(e) => poner({ folio: e.target.value })} className={campo} />
        </label>
      )}

      {falta.length > 0 && (
        <Aviso tono="ojo">
          <p className="font-medium">Antes de redactarlo:</p>
          <ul className="mt-1 grid gap-1">
            {falta.map((linea) => (
              <li key={linea}>{linea}</li>
            ))}
          </ul>
        </Aviso>
      )}
      <div>
        <button disabled={esperando} className={boton("principal")}>
          {esperando ? "Revisando…" : "Revisar y redactar"}
        </button>
      </div>
    </form>
  );
}
