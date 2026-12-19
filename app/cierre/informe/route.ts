import { NOMBRE_DE_VEREDICTO, rutConPuntos } from "@/app/_ui/formato";
import { descargaDeCsv, enCsv, type LineaDeCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { cierreDelMes, periodoPedido } from "@/lib/mes";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, nombreDelMes } from "@/lib/reglas";
import { sesionActual } from "@/lib/sesion";

const ESTADO = { pendiente: "Sin decidir", aprobada: "Aprobada", rechazada: "Rechazada" } as const;

/**
 * El cierre de un mes de un contratista como planilla: por persona, días trabajados contra
 * pagados y cotizados; lo que observó el agente y las retenciones propuestas con su decisión.
 * Solo la constructora, y queda anotado quién lo bajó.
 *
 *   GET /cierre/informe?contrato=<id>&periodo=AAAA-MM
 */
export async function GET(pedido: Request) {
  const noExiste = new Response("No existe o no lo puedes ver.", { status: 404 });
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || sesion.quien.rol === "contratista" || sesion.quien.rol === "portero") return noExiste;
  const consulta = new URL(pedido.url).searchParams;
  const periodo = periodoPedido(consulta.get("periodo"));
  const cierre = await cierreDelMes(alcance(sesion.quien), periodo, consulta.get("contrato") || undefined, true);
  if (!cierre) return noExiste;

  const nombreDe = new Map(cierre.personas.map((persona) => [persona.asignacionId, persona.nombre]));
  const fecha = fechaEnChile();
  const lineas: LineaDeCsv[] = [
    ["Cierre de mes"],
    [`${nombreDelMes(periodo)}, ${cierre.marco.contratista.razonSocial}, ${cierre.marco.obra.nombre}`],
    [`Al ${fecha}`],
    [],
    ["Planillas recibidas"],
    ...cierre.papeles.map((papel) => [papel.nombre, papel.leido ? "Leída por el agente" : "Sin leer"]),
    ...cierre.faltan.map((nombre) => [nombre, "Falta"]),
    [],
    ["Por trabajador"],
    ["Trabajador", "RUT", "Días trabajados", "Días pagados", "Días cotizados", "Días sin cotizar", "Días que confirmó", "Días que dice que no calzan", "Días que dice que trabajó y no aparecen"],
    ...cierre.personas.map((persona) => [
      persona.nombre,
      rutConPuntos(persona.rut),
      persona.diasTrabajados,
      persona.diasPagados,
      persona.diasCotizados,
      persona.diasCotizados == null ? null : Math.max(0, persona.diasTrabajados - persona.diasCotizados),
      persona.diasConfirmados,
      persona.diasQueNoCalzan,
      persona.diasQueReclamaFaltantes,
    ]),
    [],
    ["Lo que observó el agente"],
    ["Trabajador", "Regla", "Gravedad", "Qué observó", "Arreglo propuesto"],
    ...cierre.observaciones.map((observacion) => [
      (observacion.asignacionId && nombreDe.get(observacion.asignacionId)) ?? "",
      observacion.regla,
      NOMBRE_DE_VEREDICTO[observacion.gravedad],
      observacion.descripcion,
      observacion.arreglo,
    ]),
    [],
    ["Retenciones propuestas"],
    ["Monto", "Fundamento", "Estado", "Quién decidió", "Motivo de la decisión"],
    ...cierre.retenciones.map((retencion) => [
      retencion.monto,
      retencion.fundamento,
      ESTADO[retencion.estado],
      retencion.decididaPor,
      retencion.motivoDecision,
    ]),
  ];

  await db.bitacora.create({
    data: {
      obraId: cierre.marco.obraId,
      actor: "persona",
      usuarioId: sesion.quien.usuarioId,
      accion: "descargar_cierre",
      contratoMarcoId: cierre.marco.id,
      entrada: { periodo },
    },
  });
  return descargaDeCsv(enCsv(lineas), `cierre-${cierre.marco.id}-${periodo}.csv`);
}
