import { ChevronRight } from "lucide-react";
import { redirect } from "next/navigation";
import { NOMBRE_DE_ROL } from "@/app/_ui/formato";
import { Marca } from "@/app/_ui/Marca";
import { db } from "@/lib/db";
import { inicioDe, sesionActual } from "@/lib/sesion";
import { entrarComo } from "./acciones";

export default async function Entrar() {
  const sesion = await sesionActual();
  if (sesion) redirect(inicioDe(sesion));
  const usuarios = await db.usuario.findMany({ orderBy: { creadoEn: "asc" }, include: { empresa: true } });

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Marca className="size-9 text-primario" />
      <h1 className="mt-5 text-34 font-medium">La plataforma</h1>
      <p className="mt-3 text-16 text-texto-suave">
        Mantiene coherente la cadena mandante, contratista y trabajador de una obra, en el papel y en la práctica.
      </p>

      <h2 className="mt-10 text-15 font-medium">Elige con quién entrar</h2>
      {usuarios.length === 0 ? (
        <p className="mt-3 text-15 text-texto-suave">
          No hay usuarios cargados. Los datos de la demostración se cargan con pnpm db:seed.
        </p>
      ) : (
        <form action={entrarComo} className="mt-3 overflow-hidden rounded-bloque border border-borde bg-superficie">
          {usuarios.map((usuario) => (
            <button
              key={usuario.id}
              name="usuarioId"
              value={usuario.id}
              className="flex w-full cursor-pointer items-center justify-between gap-4 border-b border-borde px-4 py-3.5 text-left transition-colors duration-150 last:border-b-0 hover:bg-realce focus-visible:-outline-offset-2"
            >
              <span className="min-w-0">
                <span className="block font-medium">{usuario.nombre}</span>
                <span className="block text-13 text-texto-suave">
                  {NOMBRE_DE_ROL[usuario.rol]}, {usuario.empresa.razonSocial}
                </span>
              </span>
              <ChevronRight size={16} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue" />
            </button>
          ))}
        </form>
      )}

      <p className="mt-6 text-13 text-texto-suave">
        Entrada de demostración: no pide contraseña. Las personas, las empresas y los documentos son inventados. Cada
        trabajador entra con su enlace personal, sin crear una cuenta.
      </p>
    </main>
  );
}
