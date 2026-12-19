import Link from "next/link";
import { cargarContratosYGente, contarGente, ContratosYGente } from "@/app/_ui/ContratosYGente";
import { boton } from "@/app/_ui/estilos";
import { Marco } from "@/app/_ui/Marco";
import { Cifras, Encabezado, enumerar, Resumen, Vacio } from "@/app/_ui/Pagina";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default async function InicioDeContratista() {
  const sesion = await exigirUsuario("contratista");
  const contratos = await cargarContratosYGente(alcance(sesion.quien));
  const { gente, obras, aptos, observados, noAptos, enRevision, sinDocumentos, adentro } = contarGente(contratos);

  const porCorregir = [...noAptos, ...observados];
  const frases = [
    porCorregir.length > 0 &&
      `${enumerar(porCorregir.map(({ trabajador }) => trabajador.nombre))} ${porCorregir.length === 1 ? "tiene" : "tienen"} algo que corregir. Abre cada uno: el arreglo ya viene redactado.`,
    sinDocumentos.length > 0 &&
      `${enumerar(sinDocumentos.map(({ trabajador }) => trabajador.nombre))} todavía no ${sinDocumentos.length === 1 ? "tiene" : "tienen"} documentos cargados.`,
  ].filter((frase): frase is string => Boolean(frase));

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
                adentro.length === 0
                  ? "Ninguno puede entrar a la obra todavía."
                  : `${cuantos(adentro.length, "ya puede", "ya pueden")} entrar a la obra.`
              }`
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
            Aquí aparece tu gente con el estado de cada uno. Carga el primer trabajador con su contrato y sus papeles.
          </Vacio>
        </div>
      ) : (
        <>
          <Resumen frases={frases} className="mt-7" />
          <Cifras
            className="mt-7"
            cifras={[
              { rotulo: "Pueden entrar", valor: adentro.length },
              { rotulo: "Aptos por aprobar", valor: aptos.filter(({ ingreso }) => ingreso === "pendiente").length },
              { rotulo: "Por corregir", valor: porCorregir.length },
              { rotulo: "En revisión", valor: enRevision.length },
            ]}
          />
          <div className="mt-10">
            <ContratosYGente contratos={contratos} rol={sesion.quien.rol} />
          </div>
        </>
      )}
    </Marco>
  );
}
