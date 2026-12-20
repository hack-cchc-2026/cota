import Link from "next/link";
import { notFound } from "next/navigation";
import { boton, cx } from "@/app/_ui/estilos";
import { conMayuscula } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { FALLAS } from "@/app/propuestas/fallas";
import { db } from "@/lib/db";
import { cierreDelMes, periodoPedido } from "@/lib/mes";
import { revisarMontos } from "@/lib/mes/respaldo";
import { alcance, puede } from "@/lib/permisos";
import { estadoDePagoEstimado, nombreDelMes, pesos } from "@/lib/reglas";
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
  const revisiones = await revisarMontos(
    await db.propuesta.findMany({
      where: { AND: [alcance(sesion.quien).propuestas, { contratoMarcoId: cierre.marco.id, tipo: "retencion", estado: "pendiente" }] },
      include: { contratoMarco: true, evento: { select: { tipo: true, datos: true } } },
    }),
    alcance(sesion.quien),
  );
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
        detenido={estadoDePagoEstimado(cierre.marco.reglas, cierre.periodo)}
        analisis={
          // Solo el administrador de obra puede abrir el análisis de retención.
          sesion.quien.tipo === "usuario" && sesion.quien.rol === "administrador_obra"
            ? `/riesgo?${new URLSearchParams({ contrato: cierre.marco.id })}`
            : undefined
        }
        decidir={(retencion) =>
          decide ? (
            // El respaldo legal del monto y la decisión viven en un solo lugar.
            <p className="mt-1">
              {revisiones.get(retencion.propuestaId)?.tope != null
                ? `De ese monto, ${pesos(revisiones.get(retencion.propuestaId)!.tope!)} tienen respaldo. `
                : revisiones.get(retencion.propuestaId)?.limite != null
                  ? "Es una estimación: la puedes aprobar, pero ningún papel muestra ese monto todavía. "
                  : "Ese monto no tiene respaldo suficiente todavía. "}
              <Link href={`/propuestas?sancion=${retencion.propuestaId}`} className={cx(boton("principal", "chico"), "mt-2 flex w-fit")}>
                Ver el respaldo y decidir
              </Link>
            </p>
          ) : undefined
        }
      />
    </Marco>
  );
}
