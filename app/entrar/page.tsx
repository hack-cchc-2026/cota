import { redirect } from "next/navigation";
import { NOMBRE_DE_ROL } from "@/app/_ui/formato";
import { db } from "@/lib/db";
import { inicioDe, sesionActual } from "@/lib/sesion";
import { entrarComo } from "./acciones";

export default async function Entrar() {
  const sesion = await sesionActual();
  if (sesion) redirect(inicioDe(sesion));
  const usuarios = await db.usuario.findMany({ orderBy: { creadoEn: "asc" }, include: { empresa: true } });

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">La plataforma</h1>
      <p className="mt-3 text-stone-600">
        Mantiene coherente la cadena mandante, contratista y trabajador de una obra, en el papel y en la práctica.
      </p>

      <h2 className="mt-10 text-sm font-semibold">Elige con quién entrar</h2>
      <form action={entrarComo} className="mt-3 space-y-2">
        {usuarios.map((usuario) => (
          <button
            key={usuario.id}
            name="usuarioId"
            value={usuario.id}
            className="block w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-left hover:border-stone-400"
          >
            <span className="block font-medium">{usuario.nombre}</span>
            <span className="block text-sm text-stone-600">
              {NOMBRE_DE_ROL[usuario.rol]} · {usuario.empresa.razonSocial}
            </span>
          </button>
        ))}
      </form>
      {usuarios.length === 0 && (
        <p className="mt-3 text-sm text-stone-600">No hay usuarios cargados. Corre antes pnpm db:seed.</p>
      )}

      <p className="mt-8 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Entrada de demostración: no pide contraseña. Las personas, las empresas y los documentos son inventados.
      </p>
      <p className="mt-3 text-sm text-stone-600">
        Cada trabajador entra con su enlace personal, sin crear una cuenta.
      </p>
    </main>
  );
}
