import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { nombreDelMes, pesos } from "@/lib/reglas";
import { montosEnRiesgo, NOTA_DE_RIESGO } from "@/lib/riesgo";
import { semaforoDe, type Color } from "@/lib/semaforo";
import { COLOR, cuantos, Luz, respaldo } from "./Semaforo";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Todas las obras de la constructora en un solo lugar, con un semáforo por contratista: el color,
 * por qué, quién responde por la obra y adónde ir para resolverlo. El contratista ve solo el suyo.
 */
export default async function Obras() {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const esContratista = sesion.quien.rol === "contratista";
  const [obras, riesgos] = await Promise.all([semaforoDe(sesion.quien), montosEnRiesgo(sesion.quien)]);
  const contratistas = obras.flatMap((o) => o.contratistas);
  const en = (color: Color) => contratistas.filter((c) => c.color === color).length;
  const conteo = (["rojo", "amarillo", "verde"] as const)
    .filter((color) => en(color) > 0)
    .map((color) => `${en(color)} en ${color}`)
    .join(", ");

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={esContratista ? "Mi semáforo" : "Todas las obras"}
        estado={
          esContratista
            ? "Cómo te ve la constructora en cada obra, y qué hacer para quedar en verde."
            : `${cuantos(obras.length, "obra", "obras")} y ${cuantos(contratistas.length, "contratista", "contratistas")}${conteo ? `: ${conteo}` : ""}. Primero lo que hay que resolver.`
        }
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
              accion={
                esContratista ? undefined : (
                  <Link href={`/expediente/${obra.id}`} className={boton("secundario", "chico")}>
                    Expediente
                  </Link>
                )
              }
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
                          {(riesgos[c.contratoMarcoId]?.monto ?? 0) > 0 && (
                            <p className="mt-1 text-13 text-texto tabular-nums">
                              Monto en riesgo estimado: <b>{pesos(riesgos[c.contratoMarcoId]!.monto)}</b>, por{" "}
                              {cuantos(riesgos[c.contratoMarcoId]!.dias, "día sin cotizar", "días sin cotizar")} de{" "}
                              {cuantos(riesgos[c.contratoMarcoId]!.trabajadores, "trabajador", "trabajadores")} en{" "}
                              {nombreDelMes(riesgos[c.contratoMarcoId]!.periodo)}. <span className="text-texto-tenue">{NOTA_DE_RIESGO}</span>
                            </p>
                          )}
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

      <details className="mt-6 max-w-[72ch] text-13 text-texto-suave">
        <summary className="flex min-h-10 cursor-pointer items-center hover:text-texto">Cómo se calcula el color</summary>
        El color lo calcula la plataforma con reglas fijas, sin el agente: rojo si hay plata retenida, papeles del cierre
        vencidos, días sin cotizar, contratos vencidos de gente que trabaja o casos escalados; amarillo si algo vence en 7
        días, falta revisar o corregir papeles, o un caso espera respuesta. Las reglas están por confirmar con el abogado.
      </details>
    </Marco>
  );
}

const orden = (color: Color) => ({ rojo: 2, amarillo: 1, verde: 0 })[color];
