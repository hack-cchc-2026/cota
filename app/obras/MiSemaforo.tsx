import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { semaforoDe } from "@/lib/semaforo";
import { COLOR, ComoSeCalcula, Luz, orden, respaldo } from "./Semaforo";
import type { SesionDeUsuario } from "@/lib/sesion";

/** Cómo ve la constructora al contratista en cada obra, y qué hacer para quedar en verde. */
export async function MiSemaforo({ sesion }: { sesion: SesionDeUsuario }) {
  const obras = await semaforoDe(sesion.quien);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Mi semáforo"
        estado="Cómo te ve la constructora en cada obra, y qué hacer para quedar en verde."
      />

      {obras.length === 0 && (
        <div className="mt-6">
          <Vacio>Todavía no hay obras a tu cargo.</Vacio>
        </div>
      )}

      <div className="mt-6 grid gap-4">
        {obras
          .toSorted((a, b) => orden(b.color) - orden(a.color))
          .map((obra) => (
            <Tarjeta
              key={obra.id}
              id={`obra-${obra.id}`}
              titulo={obra.nombre}
              punto={COLOR[obra.color].punto}
              detalle={[
                obra.responsables.length > 0 &&
                  `${obra.responsables.length === 1 ? "Responsable" : "Responsables"}: ${obra.responsables.join(" y ")}, administración de obra`,
                obra.administrativos.length > 0 && `${obra.administrativos.join(" y ")}, administrativo`,
              ]
                .filter(Boolean)
                .join(" · ")}
            >
              {obra.contratistas.length === 0 ? (
                <p className="py-3 text-15 text-texto-suave">Sin contratistas todavía.</p>
              ) : (
                <ul>
                  {obra.contratistas
                    .toSorted((a, b) => orden(b.color) - orden(a.color))
                    .map((c) => (
                      <li key={c.contratoMarcoId} className="grid gap-2 border-b border-borde py-3.5 last:border-b-0 @2xl:grid-cols-[6.5rem_minmax(0,1fr)_auto] @2xl:items-start">
                        <Luz color={c.color} />
                        <div className="min-w-0">
                          <p className="font-medium">
                            {c.contratista}
                            {c.faena && <span className="font-normal text-texto-suave">, {c.faena.toLowerCase()}</span>}
                          </p>
                          <p className="mt-0.5 text-15 text-texto">{c.motivo}</p>
                          {c.motivos.length > 1 && (
                            <ul className="mt-1 grid text-15 text-texto-suave">
                              {c.motivos.slice(1).map((m) => (
                                <li key={m.frase}>
                                  <Link href={m.href} className={cx(enlace, "inline-block py-1 max-md:py-2")}>
                                    {m.frase}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          )}
                          <p className="mt-1 text-13 text-texto-tenue tabular-nums">{respaldo(c)}</p>
                        </div>
                        {c.motivos[0] && (
                          <Link href={c.motivos[0].href} className={cx(boton(c.color === "rojo" ? "principal" : "secundario", "chico"), "justify-self-start")}>
                            Resolver
                          </Link>
                        )}
                      </li>
                    ))}
                </ul>
              )}
            </Tarjeta>
          ))}
      </div>

      <ComoSeCalcula />
    </Marco>
  );
}
