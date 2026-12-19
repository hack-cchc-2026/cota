import { cargarContratosYGente, contarGente, ContratosYGente } from "@/app/_ui/ContratosYGente";
import { Marco } from "@/app/_ui/Marco";
import { Cifras, Encabezado, enumerar, Resumen, Vacio } from "@/app/_ui/Pagina";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default async function InicioDeAdministrador() {
  const sesion = await exigirUsuario("administrador_obra");
  const contratos = await cargarContratosYGente(alcance(sesion.quien));
  const { gente, obras, aptos, observados, noAptos, enRevision, adentro } = contarGente(contratos);

  const porAprobar = aptos.filter(({ ingreso }) => ingreso === "pendiente");
  const sinConfirmar = contratos.filter(
    (contrato) => !(contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn),
  );
  // Primero lo que requiere atención; lo que está bien se calla.
  const frases = [
    noAptos.length > 0 &&
      `${enumerar(noAptos.map(({ trabajador }) => trabajador.nombre))} no ${noAptos.length === 1 ? "puede" : "pueden"} entrar con los documentos que ${noAptos.length === 1 ? "tiene" : "tienen"} hoy.`,
    observados.length > 0 &&
      `${cuantos(observados.length, "legajo espera", "legajos esperan")} una corrección del contratista.`,
    porAprobar.length > 0 &&
      `${cuantos(porAprobar.length, "trabajador apto espera", "trabajadores aptos esperan")} que el administrativo apruebe su ingreso.`,
    sinConfirmar.length > 0 &&
      `Las reglas del contrato marco con ${enumerar(sinConfirmar.map(({ contratista }) => contratista.razonSocial))} siguen sin confirmar.`,
  ].filter((frase): frase is string => Boolean(frase));

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={obras.length === 1 ? obras[0] : "Tus obras"}
        estado={
          contratos.length === 0
            ? "Todavía no hay contratistas en tus obras."
            : `${cuantos(contratos.length, "contratista", "contratistas")} y ${cuantos(gente.length, "trabajador", "trabajadores")}. ${
                adentro.length === 0
                  ? "Ninguno tiene el ingreso aprobado todavía."
                  : `${cuantos(adentro.length, "tiene", "tienen")} el ingreso aprobado.`
              }`
        }
      />

      {contratos.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparece cada contratista de tus obras, con su gente y el estado de cada trabajador.</Vacio>
        </div>
      ) : (
        <>
          <Resumen frases={frases} className="mt-7" />
          <Cifras
            className="mt-7"
            cifras={[
              { rotulo: "Trabajadores", valor: gente.length },
              { rotulo: "Aptos", valor: aptos.length },
              { rotulo: "Observados", valor: observados.length },
              { rotulo: "No aptos", valor: noAptos.length },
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
