import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Quien } from "@/lib/permisos";
import type { Rol } from "@/prisma/generated/enums";
import { firmar, huellaDeEnlace, verificar } from "./firma";

const COOKIE = "sesion";
const DIAS = 7;

const Contenido = z.object({
  tipo: z.enum(["usuario", "trabajador"]),
  id: z.string(),
  vence: z.number(),
  // Solo en la sesión de un trabajador: con qué enlace entró.
  enlace: z.string().optional(),
});

export type SesionDeUsuario = {
  quien: Extract<Quien, { tipo: "usuario" }>;
  nombre: string;
  empresa: string;
};
export type SesionDeTrabajador = {
  quien: Extract<Quien, { tipo: "trabajador" }>;
  nombre: string;
};
export type Sesion = SesionDeUsuario | SesionDeTrabajador;

export async function abrirSesion(...[tipo, id, enlace]: ["usuario", string] | ["trabajador", string, string]) {
  const segundos = DIAS * 24 * 60 * 60;
  const contenido = { tipo, id, vence: Date.now() + segundos * 1000, ...(enlace ? { enlace: huellaDeEnlace(enlace) } : {}) };
  (await cookies()).set(COOKIE, firmar(contenido), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: segundos,
  });
}

export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

/**
 * Quién está mirando, o null. La cookie solo dice quién es: el rol y la empresa se leen
 * de la base en cada pedido, así que un cambio ahí vale de inmediato.
 */
export const sesionActual = cache(async (): Promise<Sesion | null> => {
  const valor = (await cookies()).get(COOKIE)?.value;
  const contenido = Contenido.safeParse(valor ? verificar(valor) : null);
  if (!contenido.success || contenido.data.vence < Date.now()) return null;
  const { tipo, id } = contenido.data;

  if (tipo === "trabajador") {
    const trabajador = await db.trabajador.findUnique({ where: { id } });
    if (!trabajador || contenido.data.enlace !== huellaDeEnlace(trabajador.enlace)) return null;
    return { quien: { tipo, trabajadorId: id }, nombre: trabajador.nombre };
  }
  const usuario = await db.usuario.findUnique({ where: { id }, include: { empresa: true } });
  if (!usuario) return null;
  return {
    quien: { tipo, usuarioId: id, rol: usuario.rol, empresaId: usuario.empresaId },
    nombre: usuario.nombre,
    empresa: usuario.empresa.razonSocial,
  };
});

/** La pantalla de inicio que le corresponde a cada uno. */
export function inicioDe(sesion: Sesion | null): string {
  if (!sesion) return "/entrar";
  if (sesion.quien.tipo === "trabajador") return "/trabajador";
  return { administrador_obra: "/administrador", administrativo_obra: "/administrativo", contratista: "/contratista", portero: "/porteria" }[
    sesion.quien.rol
  ];
}

/** Para pantallas y acciones de un rol: quien no lo tiene vuelve a su propio inicio. */
export async function exigirUsuario(...roles: Rol[]): Promise<SesionDeUsuario> {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || !roles.includes(sesion.quien.rol)) redirect(inicioDe(sesion));
  return sesion as SesionDeUsuario;
}

export async function exigirTrabajador(): Promise<SesionDeTrabajador> {
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "trabajador") redirect(inicioDe(sesion));
  return sesion as SesionDeTrabajador;
}
