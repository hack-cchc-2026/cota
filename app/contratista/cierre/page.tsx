import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { Mes } from "@/app/cierre/Mes";
import { Periodo } from "@/app/cierre/Periodo";
import { archivo, boton, rotulo } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { cierreDelMes, mensajeDeFalla, PAPELES_DEL_CIERRE, periodoPedido } from "@/lib/mes";
import { alcance } from "@/lib/permisos";
import { fechaLarga, nombreDelMes } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarCierre } from "./acciones";

export default async function CierreDelContratista({ searchParams }: PageProps<"/contratista/cierre">) {
  const sesion = await exigirUsuario("contratista");
  const { contrato, periodo: pedido, falla } = await searchParams;
  const periodo = periodoPedido(pedido);
  const contratoMarcoId = typeof contrato === "string" && contrato ? contrato : undefined;
  const cierre = await cierreDelMes(alcance(sesion.quien), periodo, contratoMarcoId);
  if (!cierre && contratoMarcoId) notFound();

  if (!cierre) {
    return (
      <Marco sesion={sesion}>
        <Encabezado titulo="Cierre de mes" />
        <div className="mt-7">
          <Vacio>Para cerrar un mes necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      </Marco>
    );
  }

  const mes = nombreDelMes(periodo);
  const mensaje = mensajeDeFalla(falla);

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Cierre de mes"
        estado={`${conMayuscula(mes)} en ${cierre.marco.obra.nombre}. Los papeles se entregan hasta el ${fechaLarga(cierre.limite)}.`}
      />
      <Periodo cierre={cierre} deQuien="obra" />
      {mensaje && (
        <Aviso tono="mal" className="mt-7">
          {mensaje}
        </Aviso>
      )}

      <form action={enviarCierre} className="mt-7 max-w-2xl rounded-fila border border-borde p-4">
        <input type="hidden" name="contratoMarcoId" value={cierre.marco.id} />
        <input type="hidden" name="periodo" value={periodo} />
        <input type="hidden" name="envio" value={randomUUID()} />
        <h2 className="text-16 font-semibold">Entregar papeles de {mes}</h2>
        <p className="mt-1 text-13 text-texto-suave">
          Puedes subirlos de a uno. Si subes de nuevo una planilla corregida, el agente vuelve a cruzar el mes.
        </p>
        <div className="mt-4 space-y-4">
          {PAPELES_DEL_CIERRE.map((papel) => (
            <label key={papel.campo} className={rotulo}>
              {papel.nombre}
              {papel.obligatorio ? "" : " (si la tienes)"}
              <input type="file" name={papel.campo} accept={FORMATOS_ACEPTADOS} className={archivo} />
            </label>
          ))}
        </div>
        <button className={`mt-4 ${boton("principal")}`}>Entregar</button>
      </form>

      <Mes cierre={cierre} />
    </Marco>
  );
}
