import Link from "next/link";
import { boton } from "@/app/_ui/estilos";
import { cuantos } from "@/app/_ui/formato";
import { AvisosDelAgente, cargarGente, contarPor, Contratos, Gente } from "@/app/_ui/Gente";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Vacio } from "@/app/_ui/Pagina";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeContratista({ searchParams }: PageProps<"/contratista">) {
  const sesion = await exigirUsuario("contratista");
  const [{ ver }, { contratos, gente, avisos }] = await Promise.all([searchParams, cargarGente(alcance(sesion.quien))]);

  const cuenta = contarPor(gente);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];
  const porCorregir = cuenta("no_entra") + cuenta("falta");

  const cargar = (
    <Link href="/contratista/cargar" className={boton("principal")}>
      Cargar trabajador
    </Link>
  );

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Mi gente"
        estado={
          gente.length === 0
            ? "Todavía no cargas trabajadores."
            : `${cuantos(gente.length, "trabajador", "trabajadores")} en ${enumerar(obras)}. ${
                cuenta("en_obra") === 0 ? "Ninguno puede" : cuantos(cuenta("en_obra"), "puede", "pueden")
              } entrar hoy${porCorregir > 0 ? ` y ${cuantos(porCorregir, "tiene", "tienen")} algo que te toca corregir` : ""}.`
        }
      >
        {gente.length > 0 && cargar}
      </Encabezado>

      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparecen tus contratos marco y tus trabajadores cuando la constructora te agregue a una obra.</Vacio>
        </div>
      ) : (
        <>
          <AvisosDelAgente avisos={avisos} className="mt-7" />
          {gente.length === 0 ? (
            <div className="mt-7">
              <Vacio accion={cargar}>
                Aquí aparece tu gente, con lo que le falta a cada uno para entrar. Carga el primer trabajador con su
                contrato y sus papeles.
              </Vacio>
            </div>
          ) : (
            <Gente gente={gente} rol="contratista" base="/contratista" ver={ver} className="mt-7" />
          )}
          <Contratos contratos={contratos} gente={gente} avisos={avisos} rol="contratista" className="mt-12" />
        </>
      )}
    </Marco>
  );
}
