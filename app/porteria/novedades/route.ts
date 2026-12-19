import { novedadesDePorteria } from "@/lib/porteria/novedades";
import { sesionActual } from "@/lib/sesion";

/**
 * Lo que pasó en la portería desde `desde` (milisegundos) y le toca a quien mira. La pantalla lo
 * pide cada pocos segundos para mostrarlo apenas pasa, sin recargar.
 */
export async function GET(pedido: Request) {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario") return Response.json({ error: "Sin permiso." }, { status: 403 });
  const ahora = new Date();
  const pedidoDesde = Number(new URL(pedido.url).searchParams.get("desde"));
  const desde = new Date(Number.isFinite(pedidoDesde) && pedidoDesde > 0 ? pedidoDesde : ahora.getTime());
  const novedades = await novedadesDePorteria(sesion.quien, desde, ahora);
  return Response.json({ ahora: ahora.getTime(), novedades }, { headers: { "cache-control": "no-store" } });
}
