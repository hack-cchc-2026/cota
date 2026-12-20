import { Building2, ListChecks } from "lucide-react";
import Link from "next/link";
import { ParteDeLaManana } from "@/app/casos/Parte";
import { db } from "@/lib/db";
import { estadoDelDiaPorContrato } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import { cuentaDelSemaforo, semaforoDe } from "@/lib/semaforo";
import type { SesionDeUsuario } from "@/lib/sesion";
import { cargarActividad, UltimoDelAgente } from "./Actividad";
import { BarraConLeyenda } from "./Barra";
import { boton, cx } from "./estilos";
import { cuantos, hoyEnChile } from "./formato";
import { cargarGente, contarPor, Contratos } from "./Gente";
import { Marco } from "./Marco";
import { EnRiesgo } from "./EnRiesgo";
import { Encabezado, Vacio } from "./Pagina";
import { alertasDe } from "./Tablero";
import { Indicador, Indicadores, Tarjeta } from "./Tarjeta";
import { CuentaDeCasos } from "./CuentaDeCasos";

/**
 * El inicio de las dos personas de la constructora: las cifras del día en una línea y enseguida lo
 * que necesita atención. Después el parte del agente, lo que está en riesgo y cómo va cada contratista.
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

          <Indicadores className="mt-4">
            <Indicador
              rotulo="Pueden entrar hoy"
              valor={String(cuenta("en_obra"))}
              sufijo={`de ${cuantos(gente.length, "trabajador", "trabajadores")}`}
            >
              <BarraConLeyenda cuenta={cuenta} />
            </Indicador>
            <Indicador rotulo="Ingresos por aprobar" valor={String(cuenta("por_aprobar"))} href="/trabajadores?ver=por_aprobar" />
            <Indicador rotulo="Detenidos por sus papeles" valor={String(detenidos)} href={`/trabajadores?ver=${cuenta("no_entra") > 0 ? "no_entra" : "falta"}`} />
            <Indicador rotulo="Sanciones por decidir" valor={String(sanciones)} href="/propuestas" />
          </Indicadores>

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
          <ParteDeLaManana quien={sesion.quien} className="mt-4" />

          <EnRiesgo quien={sesion.quien} contratos={contratos} gente={gente} className="mt-4" />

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
        </>
      )}
    </Marco>
  );
}
