import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { abrirSesion } from "@/lib/sesion";

// El enlace personal del trabajador: lo deja entrar a su carpeta sin crear una cuenta.
export async function GET(_pedido: Request, { params }: RouteContext<"/t/[enlace]">) {
  const { enlace } = await params;
  const trabajador = await db.trabajador.findUnique({ where: { enlace }, select: { id: true } });
  if (!trabajador) {
    return new Response("Este enlace no es válido. Pide uno nuevo a tu empleador.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  await abrirSesion("trabajador", trabajador.id, enlace);
  redirect("/trabajador");
}
