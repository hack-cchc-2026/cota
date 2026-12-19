import { comunicadosDePorteria } from "@/lib/porteria/comunicados";
import { sesionActual } from "@/lib/sesion";

/**
 * Lo que control le dice al portero sin que pregunte, desde `desde` (milisegundos), para la obra
 * que tiene abierta. La radio lo pide cada pocos segundos.
 */
export async function GET(pedido: Request) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario") return Response.json({ error: "Sin permiso." }, { status: 403 });
  const ahora = new Date();
  const url = new URL(pedido.url);
  const pedidoDesde = Number(url.searchParams.get("desde"));
  const desde = new Date(Number.isFinite(pedidoDesde) && pedidoDesde > 0 ? pedidoDesde : ahora.getTime());
  const comunicados = await comunicadosDePorteria(sesion.quien, url.searchParams.get("obra") ?? "", desde, ahora);
  return Response.json({ ahora: ahora.getTime(), comunicados }, { headers: { "cache-control": "no-store" } });
}
