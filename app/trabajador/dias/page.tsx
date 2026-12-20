import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { boton, campo, enlace, rotulo } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso } from "@/app/_ui/Pagina";
import { carpetaDelTrabajador, mensajeDeFalla } from "@/lib/carpeta";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirTrabajador } from "@/lib/sesion";
import { reclamarDiaFaltante, responderDia } from "../acciones";

export default async function MisDias({ searchParams }: PageProps<"/trabajador/dias">) {
  const sesion = await exigirTrabajador();
  const carpeta = await carpetaDelTrabajador(alcance(sesion.quien));
  if (!carpeta) return null;
  const mensaje = mensajeDeFalla((await searchParams).falla);

  return (
    <Marco sesion={sesion}>
      <Link href="/trabajador" className={`${enlace} inline-block py-2.5`}>
        Volver a mi carpeta
      </Link>
      <h1 className="mt-4 text-28 font-medium">Mis días</h1>
      <p className="mt-1.5 text-16 text-texto-suave">
        Los días que te registraron en la obra. Confirma los que están bien y avisa si alguno no calza: de estos días
        salen tu pago y tus cotizaciones.
      </p>
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      {carpeta.dias.length === 0 ? (
        <p className="mt-6 text-texto-suave">Todavía no tienes días registrados.</p>
      ) : (
        <ul className="mt-6 border-t border-borde">
          {carpeta.dias.map((dia) => (
            <li key={dia.registroId} className="border-b border-borde py-4">
              <p className="text-16 font-medium">
                {conMayuscula(fechaLarga(dia.fecha))}, {dia.obra}
              </p>
              <p className="text-15 text-texto-suave">
                {dia.declaradoPorEmpleador ? "Tu empleador dijo que trabajaste." : "Tu empleador no te declaró ese día."}{" "}
                {dia.marcoAsistencia
                  ? `Marcaste entrada${dia.entrada ? ` a las ${dia.entrada}` : ""}${dia.salida ? ` y salida a las ${dia.salida}` : ""}.`
                  : "No hay marca tuya en la asistencia."}
              </p>
              {dia.confirmacion === "confirmado" ? (
                <p className="mt-2 text-15">Lo confirmaste.</p>
              ) : dia.confirmacion === "no_calza" ? (
                <>
                  <p className="mt-2 text-15">Dijiste que no calza: «{dia.comentario}». La constructora ya lo sabe.</p>
                  {dia.respuestaDeLaConstructora && (
                    <p className="mt-1 text-15">La constructora te respondió: «{dia.respuestaDeLaConstructora}»</p>
                  )}
                </>
              ) : (
                <div className="mt-3 space-y-3">
                  <form action={responderDia.bind(null, dia.registroId, "confirmado")}>
                    <BotonDeEnvio className={boton("principal")}>Está bien</BotonDeEnvio>
                  </form>
                  <details>
                    <summary className="cursor-pointer py-2.5 text-15 text-primario">No calza</summary>
                    <form action={responderDia.bind(null, dia.registroId, "no_calza")} className="mt-2 max-w-md space-y-3">
                      <label className={rotulo}>
                        Qué no calza
                        <input name="comentario" required minLength={5} maxLength={500} className={campo} />
                      </label>
                      <button className={boton("secundario")}>Avisar que no calza</button>
                    </form>
                  </details>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {carpeta.contratado && (
        <details className="mt-7 max-w-md border-t border-borde pt-4">
          <summary className="cursor-pointer py-2.5 text-primario">¿Trabajaste un día que no aparece aquí?</summary>
          <form action={reclamarDiaFaltante} className="mt-3 space-y-3">
            <label className={rotulo}>
              Qué día
              <input name="fecha" type="date" required max={fechaEnChile()} className={campo} />
            </label>
            <label className={rotulo}>
              Qué pasó ese día
              <input name="comentario" required minLength={5} maxLength={500} className={campo} />
            </label>
            <button className={boton("secundario")}>Avisar a la constructora</button>
            <p className="text-13 text-texto-suave">Le llega a la constructora, no a tu empleador. Puedes ver tu aviso en tu carpeta.</p>
          </form>
        </details>
      )}
    </Marco>
  );
}
