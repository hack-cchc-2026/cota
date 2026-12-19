"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { abrirSesion, cerrarSesion } from "@/lib/sesion";

// Entrada de demostración: se elige un usuario de prueba y no se pide contraseña.
export async function entrarComo(datos: FormData) {
  const id = datos.get("usuarioId");
  const usuario = typeof id === "string" ? await db.usuario.findUnique({ where: { id } }) : null;
  if (!usuario) redirect("/entrar");
  await abrirSesion("usuario", usuario.id);
  redirect("/");
}

export async function salir() {
  await cerrarSesion();
  redirect("/entrar");
}
