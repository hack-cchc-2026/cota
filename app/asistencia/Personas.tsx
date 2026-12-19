import Link from "next/link";
import { areaDeTexto, boton, cx, enlace, rotulo } from "@/app/_ui/estilos";
import { cuantos, rutConPuntos } from "@/app/_ui/formato";
import { Estado } from "@/app/_ui/Veredicto";
import { responderReclamo } from "./acciones";
import { NOMBRE_DE_ESTADO_DEL_DIA, type EstadoDelDia, type PersonaDelDia, type ResumenDelDia } from "@/lib/dia";

const PUNTO: Record<EstadoDelDia, string> = {
  sin_ingreso: "bg-mal",
  calza: "bg-bien",
  solo_en_ficha: "bg-ojo",
  solo_en_asistencia: "bg-ojo",
  esperando_asistencia: "border-[1.5px] border-texto-tenue",
  esperando_ficha: "border-[1.5px] border-texto-tenue",
  no_vino: "border-[1.5px] border-borde-fuerte",
};

// Primero lo que no calza, después lo que espera al otro lado, al final lo que está bien.
const ORDEN: EstadoDelDia[] = ["sin_ingreso", "solo_en_asistencia", "solo_en_ficha", "esperando_ficha", "esperando_asistencia", "calza", "no_vino"];

const REJILLA = "grid gap-x-6 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]";

/** «2 calzan y 2 no calzan»: el cruce de un día, en una frase. */
export function cruceEnFrase({ calzan, noCalzan, esperando }: ResumenDelDia): string {
  const partes = [
    calzan > 0 ? cuantos(calzan, "calza", "calzan") : null,
    noCalzan > 0 ? cuantos(noCalzan, "no calza", "no calzan") : null,
    esperando > 0 ? cuantos(esperando, "espera", "esperan") + " el otro lado" : null,
  ].filter(Boolean);
  return partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}` : (partes[0] ?? "");
}

// En pantallas angostas no hay encabezado de columnas: cada dato lleva su nombre delante.
const Nombre = ({ children }: { children: string }) => <span className="text-texto-tenue @3xl:hidden">{children} </span>;

/** Quién vino un día según la ficha y según la asistencia, con lo que observó el agente. */
export function Personas({ personas }: { personas: PersonaDelDia[] }) {
  const enOrden = personas.toSorted((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
  return (
    <div role="table" className="@container">
      <div role="row" className={cx(REJILLA, "hidden border-b border-borde pb-2 text-13 text-texto-suave @3xl:grid")}>
        <span role="columnheader">Trabajador</span>
        <span role="columnheader">Ficha del contratista</span>
        <span role="columnheader">Asistencia</span>
        <span role="columnheader">Cruce</span>
      </div>
      {enOrden.map((persona) => {
        // El agente a veces repite en palabras lo que el cruce ya dice: eso no se muestra dos veces.
        const observaciones = persona.observaciones.filter(({ regla }) => regla !== persona.estado);
        const reclamo = persona.confirmacion === "no_calza" ? persona.comentarioDelTrabajador : null;
        return (
          <div
            key={persona.registroId ?? persona.asignacionId}
            role="row"
            className={cx(REJILLA, "items-start gap-y-1 border-b border-borde py-3.5 text-15 last:border-b-0")}
          >
            <div role="cell" className="min-w-0 text-16">
              {persona.asignacionId ? (
                <Link href={`/legajo/${persona.asignacionId}`} className={`font-medium ${enlace}`}>
                  {persona.nombre}
                </Link>
              ) : (
                <span className="font-medium">{persona.nombre || "Sin nombre"}</span>
              )}
              <p className="text-13 text-texto-suave">
                {rutConPuntos(persona.rut)}
                {!persona.asignacionId
                  ? ". No está cargado con ningún contratista"
                  : persona.ingreso !== "aprobado"
                    ? ". Sin ingreso aprobado"
                    : ""}
              </p>
            </div>
            <p role="cell" className="text-texto-suave">
              <Nombre>Ficha:</Nombre>
              {persona.enFicha ? `Vino${persona.faena ? `, ${persona.faena}` : ""}` : "No lo declaró"}
            </p>
            <p role="cell" className="text-texto-suave tabular-nums">
              <Nombre>Asistencia:</Nombre>
              {persona.enAsistencia
                ? `Entró ${persona.entrada ?? "sin hora"}, salió ${persona.salida ?? "sin hora"}`
                : "Sin marca"}
            </p>
            <div role="cell">
              <Estado punto={PUNTO[persona.estado]} className="whitespace-normal">
                {NOMBRE_DE_ESTADO_DEL_DIA[persona.estado]}
              </Estado>
            </div>
            {observaciones.length > 0 && (
              <ul className="mt-1 space-y-1 @3xl:col-span-3 @3xl:col-start-2">
                {observaciones.map((observacion) => (
                  <li key={observacion.id} className="flex gap-2 text-texto">
                    <span
                      aria-hidden
                      className={cx(
                        "mt-[0.55em] size-2 shrink-0 rounded-full",
                        observacion.gravedad === "no_apto" ? "bg-mal" : "bg-ojo",
                      )}
                    />
                    <span className="max-w-[72ch]">{observacion.descripcion}</span>
                  </li>
                ))}
              </ul>
            )}
            {reclamo && (
              <div className="mt-1 max-w-[72ch] text-texto @3xl:col-span-3 @3xl:col-start-2">
                <p>El trabajador dice que este día no calza: «{reclamo}»</p>
                {persona.respuestaAlReclamo ? (
                  <p className="mt-1 text-texto-suave">Se le respondió: «{persona.respuestaAlReclamo}»</p>
                ) : (
                  persona.registroId && (
                    <details className="mt-1">
                      <summary className={cx(enlace, "cursor-pointer")}>Responderle</summary>
                      <form action={responderReclamo.bind(null, persona.registroId)} className="mt-2">
                        <label className={rotulo}>
                          Respuesta para el trabajador
                          <textarea name="respuesta" required minLength={10} maxLength={1000} rows={2} className={areaDeTexto} />
                        </label>
                        <button className={cx(boton("secundario", "chico"), "mt-2")}>Enviar la respuesta</button>
                      </form>
                    </details>
                  )
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
