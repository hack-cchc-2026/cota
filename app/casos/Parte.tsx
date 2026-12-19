import { FolderOpen } from "lucide-react";
import Link from "next/link";
import { boton, cx } from "@/app/_ui/estilos";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { casosDe } from "@/lib/casos";
import type { Quien } from "@/lib/permisos";
import { aTarjeta } from "./tarjeta";

const A_LA_VISTA = 5;
const PUNTO = { mal: "bg-mal", ojo: "bg-ojo", bien: "bg-bien" } as const;

/**
 * Los casos abiertos que puede ver quien mira, para el comienzo de su inicio: qué pasa, qué
 * propone el agente y a quién le toca. Si no hay ninguno, no existe.
 */
export async function CasosAbiertos({ quien, className }: { quien: Quien; className?: string }) {
  const guardados = await casosDe(quien);
  if (guardados.length === 0) return null;
  const casos = await Promise.all(guardados.map((caso) => aTarjeta(caso)));
  const tuyos = casos.filter(({ propuesta }) => propuesta?.decide).length;

  return (
    <Tarjeta
      id="casos"
      titulo="Casos del agente"
      icono={FolderOpen}
      cuenta={casos.length}
      detalle={
        tuyos === 0
          ? "Ninguno espera tu respuesta. El agente los sigue hasta que se cierren."
          : `${tuyos === 1 ? "1 espera" : `${tuyos} esperan`} tu respuesta. El agente dice qué hizo y qué propone; tú decides.`
      }
      accion={
        <Link href="/casos" className={cx(boton("fantasma", "chico"), "shrink-0")}>
          Ver todos
        </Link>
      }
      className={className}
    >
      <ul>
        {casos.slice(0, A_LA_VISTA).map((caso) => (
          <li key={caso.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-borde py-3 last:border-b-0">
            <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 self-start rounded-full", PUNTO[caso.tono])} />
            <div className="min-w-0 flex-1 basis-64">
              <p className="font-medium text-pretty">{caso.titulo}</p>
              <p className="text-13 text-texto-suave">
                {caso.propuesta ? `Propongo: ${caso.propuesta.texto}` : (caso.pasos.at(-1)?.texto ?? caso.consecuencia)}
                {caso.propuesta && !caso.propuesta.decide && caso.propuesta.laDecide && ` La decide ${caso.propuesta.laDecide}.`}
              </p>
            </div>
            <Link
              href={`/casos?caso=${caso.id}`}
              className={cx(boton(caso.propuesta?.decide ? "principal" : "secundario"), "ml-6 w-44 @2xl:ml-0")}
            >
              {caso.propuesta?.decide ? "Revisar y decidir" : "Ver el caso"}
            </Link>
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}
