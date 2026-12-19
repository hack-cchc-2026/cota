import Link from "next/link";
import { enlace } from "@/app/_ui/estilos";
import { rutConPuntos } from "@/app/_ui/formato";
import { Estado } from "@/app/_ui/Veredicto";
import { NOMBRE_DE_ESTADO_DEL_DIA, type EstadoDelDia, type PersonaDelDia } from "@/lib/dia";

const PUNTO: Record<EstadoDelDia, string> = {
  calza: "bg-bien",
  solo_en_ficha: "bg-ojo",
  solo_en_asistencia: "bg-ojo",
  esperando_asistencia: "border-[1.5px] border-texto-tenue",
  esperando_ficha: "border-[1.5px] border-texto-tenue",
  no_vino: "border-[1.5px] border-borde-fuerte",
};

const horas = ({ enAsistencia, entrada, salida }: PersonaDelDia) =>
  enAsistencia ? `Entró ${entrada ?? "sin hora"}, salió ${salida ?? "sin hora"}` : "Sin marca";

/** Quién vino un día según la ficha y según la asistencia, con lo que observó el agente. */
export function Personas({ personas }: { personas: PersonaDelDia[] }) {
  return (
    <ul className="border-y border-borde">
      {personas.map((persona) => (
        <li
          key={persona.registroId ?? persona.asignacionId}
          className="grid gap-x-6 gap-y-1 border-b border-borde py-3 last:border-b-0 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_minmax(0,2fr)_auto]"
        >
          <div className="min-w-0">
            {persona.asignacionId ? (
              <Link href={`/legajo/${persona.asignacionId}`} className={`font-medium ${enlace}`}>
                {persona.nombre}
              </Link>
            ) : (
              <span className="font-medium">{persona.nombre || "Sin nombre"}</span>
            )}
            <p className="text-13 text-texto-suave">
              {rutConPuntos(persona.rut)}
              {persona.asignacionId ? "" : ". No está cargado con ningún contratista"}
            </p>
          </div>
          <p className="text-texto-suave">
            {persona.enFicha ? `En la ficha: ${persona.faena ?? "sin faena declarada"}` : "No está en la ficha"}
          </p>
          <p className="text-texto-suave">{horas(persona)}</p>
          <Estado punto={PUNTO[persona.estado]}>{NOMBRE_DE_ESTADO_DEL_DIA[persona.estado]}</Estado>
          {persona.observaciones.length > 0 && (
            <ul className="col-span-full mt-1 space-y-1 text-15">
              {persona.observaciones.map((observacion) => (
                <li key={observacion.id} className="flex gap-2">
                  <span
                    aria-hidden
                    className={`mt-[0.55em] size-2 shrink-0 rounded-full ${observacion.gravedad === "no_apto" ? "bg-mal" : "bg-ojo"}`}
                  />
                  <span className="max-w-[72ch]">{observacion.descripcion}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
