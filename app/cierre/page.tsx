import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import { notFound } from "next/navigation";
import { areaDeTexto, boton, campo, cx, rotulo } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { decidirSancion } from "@/app/propuestas/acciones";
import { FALLAS } from "@/app/propuestas/fallas";
import { cierreDelMes, periodoPedido } from "@/lib/mes";
import { alcance, puede } from "@/lib/permisos";
import { nombreDelMes } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { Mes } from "./Mes";
import { Periodo } from "./Periodo";

export default async function CierreDeMes({ searchParams }: PageProps<"/cierre">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { contrato, periodo: pedido, falla } = await searchParams;
  const periodo = periodoPedido(pedido);
  const contratoMarcoId = typeof contrato === "string" && contrato ? contrato : undefined;
  const cierre = await cierreDelMes(alcance(sesion.quien), periodo, contratoMarcoId, true);
  if (!cierre && contratoMarcoId) notFound();

  if (!cierre) {
    return (
      <Marco sesion={sesion} lienzo>
        <Encabezado titulo="Cierre de mes" />
        <div className="mt-6">
          <Vacio>Todavía no hay contratos marco en tus obras.</Vacio>
        </div>
      </Marco>
    );
  }

  const decide = puede(sesion.quien, "decidir_sancion");
  const volver = `/cierre?${new URLSearchParams({ contrato: cierre.marco.id, periodo })}`;
  const mensaje = typeof falla === "string" && falla in FALLAS ? FALLAS[falla as keyof typeof FALLAS] : null;

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        titulo="Cierre de mes"
        estado={`${conMayuscula(nombreDelMes(periodo))}, ${cierre.marco.contratista.razonSocial} en ${cierre.marco.obra.nombre}. Días trabajados contra días cotizados.`}
      >
        {cierre.personas.length > 0 && (
          <a href={`/cierre/informe?${new URLSearchParams({ contrato: cierre.marco.id, periodo })}`} className={boton("secundario")}>
            Descargar el cierre
          </a>
        )}
      </Encabezado>
      <Periodo cierre={cierre} deQuien="contratista" />
      {mensaje && (
        <Aviso tono="mal" className="mt-5">
          {mensaje}
        </Aviso>
      )}
      <Mes
        cierre={cierre}
        decidir={(retencion) =>
          decide ? (
            <form className="mt-2 grid max-w-2xl gap-x-4 gap-y-3 @2xl:grid-cols-[12rem_minmax(0,1fr)]">
              <input type="hidden" name="volver" value={volver} />
              {retencion.monto != null && (
                <label className={rotulo}>
                  Monto a retener, en pesos
                  <input name="monto" inputMode="numeric" defaultValue={retencion.monto} className={cx(campo, "tabular-nums")} />
                </label>
              )}
              <label className={cx(rotulo, retencion.monto == null && "@2xl:col-span-2")}>
                Motivo <span className="font-normal text-texto-tenue">(obligatorio para rechazar o para cambiar el monto)</span>
                <textarea name="motivo" rows={2} maxLength={600} className={areaDeTexto} />
              </label>
              <div className="flex flex-wrap gap-3 @2xl:col-span-2">
                <BotonDeEnvio formAction={decidirSancion.bind(null, retencion.propuestaId, "aprobada")} className={boton("principal")}>
                  Aprobar la retención
                </BotonDeEnvio>
                <button formAction={decidirSancion.bind(null, retencion.propuestaId, "rechazada")} className={boton("secundario")}>
                  Rechazar
                </button>
              </div>
            </form>
          ) : undefined
        }
      />
    </Marco>
  );
}
