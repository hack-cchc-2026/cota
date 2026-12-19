import { Building2, ListChecks, Scale, TriangleAlert, UserCheck, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { ParteDeLaManana } from "@/app/casos/Parte";
import { db } from "@/lib/db";
import { estadoDelDiaPorContrato } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { cuentaDelSemaforo, semaforoDe } from "@/lib/semaforo";
import type { SesionDeUsuario } from "@/lib/sesion";
import { cargarActividad, UltimoDelAgente } from "./Actividad";
import { BarraConLeyenda } from "./Barra";
import { boton, cx, enlace } from "./estilos";
import { cuantos, hoyEnChile } from "./formato";
import { cargarGente, contarPor, Contratos } from "./Gente";
import { Marco } from "./Marco";
import { EnRiesgo } from "./EnRiesgo";
import { Encabezado, Vacio } from "./Pagina";
import { alertasDe } from "./Tablero";
import { Indicador, Tarjeta } from "./Tarjeta";
import { CuentaDeCasos } from "./CuentaDeCasos";

/**
 * El inicio de las dos personas de la constructora. Primero la vista general de sus contratistas:
 * cuántos pueden entrar, qué espera una aprobación, quién está detenido y cómo va cada contrato.
 * Después el semáforo y lo que está en riesgo, el parte del agente y lo que necesita atención.
 */
export async function InicioDeObra({ sesion }: { sesion: SesionDeUsuario }) {
  const { rol } = sesion.quien;
  const miAlcance = alcance(sesion.quien);
  const [{ contratos, gente, avisos }, hechos, dia, sanciones, semaforo] = await Promise.all([
    cargarGente(miAlcance),
    cargarActividad(miAlcance, 150),
    estadoDelDiaPorContrato(miAlcance),
    db.propuesta.count({
      where: { AND: [miAlcance.propuestas, { estado: "pendiente", tipo: { in: ["amonestacion", "multa", "retencion"] } }] },
    }),
    semaforoDe(sesion.quien),
  ]);
  const luces = new Map(
    semaforo.flatMap(({ contratistas }) =>
      contratistas.map((c) => [c.contratoMarcoId, { color: c.color, motivo: c.motivo, href: c.motivos[0]?.href }] as const),
    ),
  );
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];
  const cuenta = contarPor(gente);
  const detenidos = cuenta("no_entra") + cuenta("falta");
  const alertas = alertasDe(gente, contratos, dia, sanciones, rol);
  const aprueba = rol === "administrativo_obra";

  return (
    <Marco sesion={sesion} lienzo={contratos.length > 0}>
      <Encabezado
        titulo={obras.length === 1 ? obras[0] : "Tus obras"}
        estado={contratos.length === 0 ? "Todavía no hay contratistas en tus obras." : `Así está la obra hoy, ${hoyEnChile()}.`}
      >
        {rol === "administrador_obra" && (
          <>
            <Link href="/administrador/obra" className={boton("secundario")}>
              Puesta en marcha
            </Link>
            <Link href="/administrador/contratista" className={boton("secundario")}>
              Agregar contratista
            </Link>
          </>
        )}
      </Encabezado>

      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí se ve cuántos trabajadores pueden entrar, qué necesita atención y lo que hizo el agente.</Vacio>
        </div>
      ) : (
        <>
          <CuentaDeCasos quien={sesion.quien} className="mt-6" />

          <div className="mt-4 grid gap-4 @lg:grid-cols-2 @6xl:grid-cols-4">
            <Indicador
              rotulo="Pueden entrar hoy"
              icono={UserCheck}
              valor={String(cuenta("en_obra"))}
              sufijo={`de ${cuantos(gente.length, "trabajador", "trabajadores")}`}
            >
              <BarraConLeyenda cuenta={cuenta} />
            </Indicador>
            <Indicador
              rotulo="Ingresos por aprobar"
              icono={UserRoundCheck}
              valor={String(cuenta("por_aprobar"))}
              sufijo={cuenta("por_aprobar") === 1 ? "trabajador" : "trabajadores"}
            >
              {cuenta("por_aprobar") === 0 ? (
                "Nadie espera una aprobación."
              ) : aprueba ? (
                <>
                  Tienen sus documentos revisados y sin observaciones.{" "}
                  <Link href="/trabajadores?ver=por_aprobar" className={enlace}>
                    Revisar y aprobar
                  </Link>
                </>
              ) : (
                "Tienen sus documentos revisados y sin observaciones. Los aprueba el administrativo de obra."
              )}
            </Indicador>
            <Indicador
              rotulo="Detenidos por sus papeles"
              icono={TriangleAlert}
              valor={String(detenidos)}
              sufijo={detenidos === 1 ? "trabajador" : "trabajadores"}
            >
              {detenidos === 0
                ? "Nadie está detenido."
                : `${cuenta("no_entra")} no ${cuenta("no_entra") === 1 ? "puede" : "pueden"} entrar y a ${cuenta("falta")} ${
                    cuenta("falta") === 1 ? "le" : "les"
                  } falta algo. Le toca al contratista.`}
            </Indicador>
            <Indicador rotulo="Sanciones por decidir" icono={Scale} valor={String(sanciones)} sufijo={sanciones === 1 ? "propuesta" : "propuestas"}>
              {sanciones === 0 ? (
                "El agente no ha propuesto ninguna."
              ) : rol === "administrador_obra" ? (
                <>
                  El agente las propone; no se aplican solas.{" "}
                  <Link href="/propuestas" className={enlace}>
                    Decidir
                  </Link>
                </>
              ) : (
                <>
                  Las decide el administrador de obra.{" "}
                  <Link href="/propuestas" className={enlace}>
                    Ver el fundamento
                  </Link>
                </>
              )}
            </Indicador>
          </div>

          <Tarjeta
            id="contratos"
            titulo="Contratistas"
            icono={Building2}
            cuenta={contratos.length}
            detalle={`${cuentaDelSemaforo(semaforo).frase} Primero lo que hay que resolver.`}
            accion={
              <Link href="/obras" className="inline-flex h-8 shrink-0 items-center max-md:h-10 rounded-full px-2 text-13 text-texto-suave hover:text-texto">
                Ver todas las obras
              </Link>
            }
            className="mt-4"
          >
            <Contratos contratos={contratos} gente={gente} avisos={avisos} rol={rol} semaforo={luces} />
          </Tarjeta>

          <EnRiesgo quien={sesion.quien} contratos={contratos} gente={gente} className="mt-4" />

          <ParteDeLaManana quien={sesion.quien} className="mt-4" />

          <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
            <Tarjeta id="alertas" titulo="Necesita atención" icono={ListChecks} cuenta={alertas.length}>
              {alertas.length === 0 ? (
                <p className="pb-3 text-texto-suave">
                  Nada espera a nadie hoy. Cuando llegue un documento, el agente lo revisa solo y lo que haga falta aparece aquí.
                </p>
              ) : (
                <ul>
                  {alertas.map((alerta) => (
                    <li key={alerta.clave} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-borde py-3 last:border-b-0">
                      <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 self-start rounded-full", alerta.punto)} />
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="font-medium text-pretty">{alerta.titulo}</p>
                        <p className="text-13 text-texto-suave">{alerta.detalle}</p>
                      </div>
                      {alerta.accion && (
                        <Link
                          href={alerta.accion.href}
                          className={cx(boton(alerta.accion.principal ? "principal" : "secundario"), "ml-6 w-44 @2xl:ml-0")}
                        >
                          {alerta.accion.nombre}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Tarjeta>
            <UltimoDelAgente hechos={hechos} />
          </div>
        </>
      )}
    </Marco>
  );
}
