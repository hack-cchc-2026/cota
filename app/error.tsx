"use client";

import { useEffect } from "react";
import { boton } from "./_ui/estilos";
import { Marca } from "./_ui/Marca";

/** Algo falló al armar la pantalla. Se dice sin tecnicismos, con cómo seguir y sin mostrar el detalle. */
export default function Falla({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Marca className="size-9 text-primario" />
      <h1 className="mt-5 text-28 font-medium text-balance">Esta pantalla no se pudo cargar</h1>
      <p role="alert" className="mt-3 text-16 text-texto-suave">
        Prueba de nuevo en un momento. Si acabas de enviar algo, revisa primero si quedó guardado antes de mandarlo otra vez.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        <button type="button" onClick={() => window.location.reload()} className={boton("principal")}>
          Intentar de nuevo
        </button>
        {/* Un enlace normal, para que la página parta de cero. */}
        <a href="/" className={boton("secundario")}>
          Volver al inicio
        </a>
      </div>
      {error.digest && <p className="mt-6 text-13 text-texto-tenue">Código para soporte: {error.digest}</p>}
    </main>
  );
}
