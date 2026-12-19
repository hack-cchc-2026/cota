import Link from "next/link";
import { boton } from "@/app/_ui/estilos";
import { cuantos } from "@/app/_ui/formato";
import { cargarGente, Gente } from "@/app/_ui/Gente";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Vacio, Vistas } from "@/app/_ui/Pagina";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { MiGente } from "./MiGente";

/** La lista completa de trabajadores, para los tres roles con cuenta: cada uno ve la suya. */
export default async function Trabajadores({ searchParams }: PageProps<"/trabajadores">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { rol } = sesion.quien;
  const esContratista = rol === "contratista";
  const [{ ver }, { contratos, gente }] = await Promise.all([searchParams, cargarGente(alcance(sesion.quien))]);
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];

  const cargar = (
    <Link href="/contratista/cargar" className={boton("principal")}>
      Cargar trabajador
    </Link>
  );

  return (
    <Marco sesion={sesion} lienzo={esContratista && gente.length > 0}>
      <Encabezado
        titulo={esContratista ? "Mi gente" : "Trabajadores"}
        estado={
          gente.length === 0
            ? esContratista
              ? "Todavía no cargas trabajadores."
              : "Los contratistas todavía no cargan trabajadores."
            : `${cuantos(gente.length, "trabajador", "trabajadores")}${
                esContratista ? "" : ` de ${cuantos(contratos.length, "contratista", "contratistas")}`
              } en ${enumerar(obras)}${esContratista ? "." : ", agrupados por lo que les falta para entrar."}`
        }
      >
        {esContratista ? gente.length > 0 && cargar : gente.length > 0 && <Vistas activa="estado" />}
      </Encabezado>

      {gente.length === 0 ? (
        <div className="mt-7">
          <Vacio accion={esContratista && contratos.length > 0 ? cargar : undefined}>
            Aquí aparece cada trabajador con lo que le falta para entrar a la obra y el arreglo que preparó el agente.
          </Vacio>
        </div>
      ) : esContratista ? (
        <MiGente gente={gente} ver={ver} />
      ) : (
        <Gente gente={gente} rol={rol} base="/trabajadores" ver={ver} className="mt-7" />
      )}
    </Marco>
  );
}
