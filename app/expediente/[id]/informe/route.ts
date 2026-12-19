import { db } from "@/lib/db";
import { expedienteDeObra } from "@/lib/expediente";
import { informeEnCsv } from "@/lib/expediente/informe";
import { alcance } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas";
import { sesionActual } from "@/lib/sesion";

// El expediente de la obra para descargar. Solo la constructora, y queda anotado quién lo bajó.
export async function GET(_pedido: Request, { params }: RouteContext<"/expediente/[id]/informe">) {
  const sesion = await sesionActual();
  const noExiste = new Response("No existe o no lo puedes ver.", { status: 404 });
  if (sesion?.quien.tipo !== "usuario" || sesion.quien.rol === "contratista") return noExiste;
  const { id } = await params;
  const expediente = await expedienteDeObra(alcance(sesion.quien), id);
  if (!expediente) return noExiste;

  const fecha = fechaEnChile();
  await db.bitacora.create({
    data: { obraId: expediente.obra.id, actor: "persona", usuarioId: sesion.quien.usuarioId, accion: "descargar_informe", entrada: { fecha } },
  });
  // La marca inicial hace que la planilla lea bien las tildes.
  return new Response(`﻿${informeEnCsv(expediente, fecha)}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="informe-${expediente.obra.id}-${fecha}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
