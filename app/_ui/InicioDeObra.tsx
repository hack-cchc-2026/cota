import Link from "next/link";
import { db } from "@/lib/db";
import { estadoDelDiaPorContrato } from "@/lib/dia";
import { alcance } from "@/lib/permisos";
import type { SesionDeUsuario } from "@/lib/sesion";
import { cargarActividad, UltimoDelAgente } from "./Actividad";
import { boton } from "./estilos";
import { hoyEnChile } from "./formato";
import { cargarGente, Contratos } from "./Gente";
import { Marco } from "./Marco";
import { Encabezado, Vacio } from "./Pagina";
import { Alertas, Entrada } from "./Tablero";

/**
 * El inicio de las dos personas de la constructora: cuántos pueden entrar hoy, qué necesita
 * atención, cómo va cada contratista y lo último que hizo el agente. La lista completa está
 * en «Trabajadores»; aquí solo lo que hay que saber al entrar.
 */
export async function InicioDeObra({ sesion }: { sesion: SesionDeUsuario }) {
  const { rol } = sesion.quien;
  const miAlcance = alcance(sesion.quien);
  const [{ contratos, gente, avisos }, hechos, dia, sanciones] = await Promise.all([
    cargarGente(miAlcance),
    cargarActividad(miAlcance, 150),
    estadoDelDiaPorContrato(miAlcance),
    db.propuesta.count({
      where: { AND: [miAlcance.propuestas, { estado: "pendiente", tipo: { in: ["amonestacion", "multa", "retencion"] } }] },
    }),
  ]);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];

  return (
    <Marco sesion={sesion}>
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
          <Entrada gente={gente} deQuien="trabajadores" className="mt-8" />
          <div className="mt-10 grid gap-x-12 gap-y-10 @4xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <Alertas gente={gente} contratos={contratos} dia={dia} sanciones={sanciones} rol={rol} />
            <div className="@container min-w-0">
              <UltimoDelAgente hechos={hechos} />
            </div>
          </div>
          <Contratos contratos={contratos} gente={gente} avisos={avisos} rol={rol} className="mt-12" />
        </>
      )}
    </Marco>
  );
}
