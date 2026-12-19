import Link from "next/link";
import { boton } from "@/app/_ui/estilos";
import { hoyEnChile } from "@/app/_ui/formato";
import { AvisosDelAgente, cargarGente, Contratos } from "@/app/_ui/Gente";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Vacio } from "@/app/_ui/Pagina";
import { Alertas, Entrada } from "@/app/_ui/Tablero";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

export default async function InicioDeContratista() {
  const sesion = await exigirUsuario("contratista");
  const { contratos, gente, avisos } = await cargarGente(alcance(sesion.quien));
  const obras = [...new Set(contratos.map(({ obra }) => obra.nombre))];

  const cargar = (
    <Link href="/contratista/cargar" className={boton("principal")}>
      Cargar trabajador
    </Link>
  );

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={sesion.empresa}
        estado={
          contratos.length === 0
            ? "Todavía no estás en ninguna obra."
            : `Así está tu gente en ${enumerar(obras)} hoy, ${hoyEnChile()}.`
        }
      >
        {gente.length > 0 && cargar}
      </Encabezado>

      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparecen tus contratos marco y tus trabajadores cuando la constructora te agregue a una obra.</Vacio>
        </div>
      ) : gente.length === 0 ? (
        <div className="mt-7">
          <Vacio accion={cargar}>
            Aquí se ve cuántos de tus trabajadores pueden entrar y qué le falta a cada uno. Carga el primero con su
            contrato y sus papeles.
          </Vacio>
        </div>
      ) : (
        <>
          <Entrada gente={gente} deQuien="de tus trabajadores" className="mt-8" />
          <div className="mt-10 grid gap-x-12 gap-y-10 @4xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <Alertas gente={gente} contratos={contratos} rol="contratista" />
            <div className="@container min-w-0">
              <AvisosDelAgente avisos={avisos} />
            </div>
          </div>
          <Contratos contratos={contratos} gente={gente} avisos={avisos} rol="contratista" className="mt-12" />
        </>
      )}
    </Marco>
  );
}
