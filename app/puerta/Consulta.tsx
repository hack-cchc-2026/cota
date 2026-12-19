"use client";

import Link from "next/link";
import { useActionState } from "react";
import { boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { Aviso } from "@/app/_ui/Pagina";
import { Estado } from "@/app/_ui/Veredicto";
import { consultar, type Consulta as Resultado } from "./acciones";

export function Consulta() {
  const [resultado, accion, consultando] = useActionState<Resultado, FormData>(consultar, null);
  const respuestas = resultado?.respuestas;

  return (
    <>
      <form action={accion} className="mt-7 flex max-w-md flex-wrap items-end gap-3">
        <label className={cx(rotulo, "min-w-0 flex-1")}>
          RUT o nombre
          <input name="rut" required defaultValue={resultado?.rut} placeholder="15.326.748-0 o Carlos Fuentes" autoComplete="off" className={campo} />
        </label>
        <button disabled={consultando} className={boton("principal")}>
          {consultando ? "Consultando" : "Consultar"}
        </button>
      </form>

      <div aria-live="polite">
        {resultado && respuestas === null && (
          <Aviso tono="mal" className="mt-7">
            No se puede buscar con eso. Escribe el RUT completo, con su dígito verificador, o al menos tres letras del nombre.
          </Aviso>
        )}
        {respuestas?.length === 0 && (
          <Aviso tono="mal" className="mt-7">
            No entra: nadie con ese RUT o ese nombre está cargado en tus obras. Su empleador tiene que cargarlo con sus documentos.
          </Aviso>
        )}
        {respuestas && respuestas.length > 0 && (
          <ul className="mt-7 max-w-3xl border-t border-borde">
            {respuestas.map((respuesta) => (
              <li key={respuesta.asignacionId} className="border-b border-borde py-4">
                <p className="text-19 font-medium">{respuesta.nombre}</p>
                <p className="text-15 text-texto-suave">
                  {respuesta.contratista}, {respuesta.obra}
                </p>
                <p className="mt-2">
                  <Estado punto={respuesta.entra ? "bg-bien" : "bg-mal"}>{respuesta.entra ? "Puede entrar" : "No entra"}</Estado>
                </p>
                {respuesta.motivo && <p className="mt-1 max-w-[72ch]">{respuesta.motivo}</p>}
                <Link href={`/legajo/${respuesta.asignacionId}`} className={cx(enlace, "mt-2 inline-block")}>
                  Ver su legajo
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
