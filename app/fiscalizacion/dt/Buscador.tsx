"use client";

import { useState } from "react";
import { campo, rotulo } from "@/app/_ui/estilos";

const comparar = (texto: string) => texto.normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase().replace(/[.\-\s]/g, "");

/**
 * Busca a un trabajador de la lista por nombre o por RUT. Las fichas ya están en la página: aquí
 * solo se esconden las que no calzan, así que la búsqueda no hace ningún pedido.
 */
export function Buscador({ total }: { total: number }) {
  const [visibles, setVisibles] = useState(total);
  function buscar(escrito: string) {
    const buscado = comparar(escrito);
    let quedan = 0;
    document.querySelectorAll<HTMLElement>("[data-trabajador]").forEach((ficha) => {
      const calza = comparar(ficha.dataset.trabajador ?? "").includes(buscado);
      ficha.hidden = !calza;
      if (calza) quedan += 1;
    });
    setVisibles(quedan);
  }
  return (
    <div className="mt-8 print:hidden">
      <label className={rotulo}>
        Buscar a un trabajador por nombre o RUT
        <input type="search" autoComplete="off" onChange={(evento) => buscar(evento.target.value)} className={campo} />
      </label>
      <p className="mt-1.5 text-13 text-texto-suave" aria-live="polite">
        {visibles === total ? `${total} trabajadores en la lista.` : visibles === 0 ? "Nadie calza con lo escrito." : `${visibles} de ${total} trabajadores.`}
      </p>
    </div>
  );
}
