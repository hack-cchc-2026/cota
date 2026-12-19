import { alcance } from "@/lib/permisos";
import { inicioDe, type SesionDeUsuario } from "@/lib/sesion";
import { cargarActividad, UltimoDelAgente } from "./Actividad";
import { cuantos } from "./formato";
import { cargarGente, contarPor, Contratos, Gente } from "./Gente";
import { Marco } from "./Marco";
import { Encabezado, Vacio, Vistas } from "./Pagina";

/**
 * El inicio de las dos personas de la constructora. Ven a la misma gente; cambia qué grupo
 * va primero y qué se le dice a cada una, porque solo el administrativo aprueba ingresos.
 */
export async function InicioDeObra({ sesion, ver }: { sesion: SesionDeUsuario; ver: unknown }) {
  const { rol } = sesion.quien;
  const miAlcance = alcance(sesion.quien);
  const [{ contratos, gente, avisos }, hechos] = await Promise.all([cargarGente(miAlcance), cargarActividad(miAlcance, 150)]);

  const cuenta = contarPor(gente);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];
  const sinEntrar = cuenta("no_entra") + cuenta("falta");
  const base = inicioDe(sesion);

  const hoy =
    rol === "administrativo_obra"
      ? cuenta("por_aprobar") > 0
        ? `${cuantos(cuenta("por_aprobar"), "espera", "esperan")} tu aprobación para entrar.`
        : "Ningún ingreso espera tu aprobación."
      : `${cuenta("en_obra") === 0 ? "Ninguno puede" : cuantos(cuenta("en_obra"), "puede", "pueden")} entrar hoy${
          sinEntrar > 0 ? ` y ${cuantos(sinEntrar, "no puede", "no pueden")} hasta que su contratista corrija` : ""
        }.`;

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={obras.length === 1 ? obras[0] : "Tus obras"}
        estado={
          contratos.length === 0
            ? "Todavía no hay contratistas en tus obras."
            : gente.length === 0
              ? "Los contratistas todavía no cargan trabajadores."
              : `${cuantos(gente.length, "trabajador", "trabajadores")} de ${cuantos(contratos.length, "contratista", "contratistas")}. ${hoy}`
        }
      >
        {gente.length > 0 && <Vistas activa="estado" porEstado={base} />}
      </Encabezado>

      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparece cada trabajador de tus contratistas, con lo que le falta para entrar y lo que hizo el agente.</Vacio>
        </div>
      ) : (
        <>
          <UltimoDelAgente hechos={hechos} className="mt-7" />
          {gente.length > 0 && <Gente gente={gente} rol={rol} base={base} ver={ver} className="mt-7" />}
          <Contratos contratos={contratos} gente={gente} avisos={avisos} rol={rol} className="mt-12" />
        </>
      )}
    </Marco>
  );
}
