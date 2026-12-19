import type { ReactNode } from "react";
import { salir } from "@/app/entrar/acciones";
import type { Sesion } from "@/lib/sesion";
import { NOMBRE_DE_ROL } from "./formato";

/** El marco de toda pantalla con sesión: quién mira, por cuenta de quién, y cómo salir. */
export function Marco({ sesion, children }: { sesion: Sesion; children: ReactNode }) {
  const detalle =
    "empresa" in sesion && sesion.quien.tipo === "usuario"
      ? `${NOMBRE_DE_ROL[sesion.quien.rol]} · ${sesion.empresa}`
      : "Trabajador";
  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
          <span className="text-sm font-semibold tracking-tight">La plataforma</span>
          <div className="flex items-center gap-4">
            <div className="text-right leading-tight">
              <p className="text-sm font-medium">{sesion.nombre}</p>
              <p className="text-xs text-stone-500">{detalle}</p>
            </div>
            <form action={salir}>
              <button className="rounded-md border border-stone-300 px-3 py-1.5 text-sm hover:bg-stone-100">
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
