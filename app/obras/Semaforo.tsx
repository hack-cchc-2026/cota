import Link from "next/link";
import { boton, cx } from "@/app/_ui/estilos";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { Quien } from "@/lib/permisos";
import { cuentaDelSemaforo, semaforoDe, type Color, type ObraConSemaforo } from "@/lib/semaforo";

export const COLOR: Record<Color, { punto: string; nombre: string; suave: string }> = {
  rojo: { punto: "bg-mal", nombre: "Rojo", suave: "bg-mal-suave" },
  amarillo: { punto: "bg-ojo", nombre: "Amarillo", suave: "bg-ojo-suave" },
  verde: { punto: "bg-bien", nombre: "Verde", suave: "bg-bien-suave" },
};

export const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Los números que respaldan el color, en una línea. */
export function respaldo({ medidas }: ObraConSemaforo["contratistas"][number]): string {
  const partes = [`${medidas.enRegla} de ${medidas.trabajadores} en regla`];
  if (medidas.vencidos) partes.push(cuantos(medidas.vencidos, "vencido", "vencidos"));
  if (medidas.porVencer) partes.push(`${medidas.porVencer} por vencer`);
  if (medidas.cierre.exigible) {
    partes.push(medidas.cierre.faltan.length ? `cierre: falta ${medidas.cierre.faltan.length === 2 ? "F30-1 y cotizaciones" : medidas.cierre.faltan[0]}` : "cierre completo");
  }
  if (medidas.casosEsperando + medidas.casosEscalados) {
    partes.push(cuantos(medidas.casosEsperando + medidas.casosEscalados, "caso esperando", "casos esperando"));
  }
  if (medidas.retenciones) partes.push(cuantos(medidas.retenciones, "retención", "retenciones"));
  return partes.join(" · ");
}

export function Luz({ color }: { color: Color }) {
  return (
    <span className={cx("inline-flex h-6 shrink-0 items-center gap-1.5 justify-self-start rounded-full px-2.5 text-13 font-medium", COLOR[color].suave)}>
      <span aria-hidden className={cx("size-2 rounded-full", COLOR[color].punto)} />
      {COLOR[color].nombre}
    </span>
  );
}

/**
 * El semáforo de contratistas para la entrada: cada contratista con su color, el motivo más grave
 * y un botón para resolverlo, del peor al mejor. `obraId` lo deja en una sola obra.
 */
export async function SemaforoDeContratistas({
  quien,
  obraId,
  className,
}: {
  quien: Extract<Quien, { tipo: "usuario" }>;
  obraId?: string;
  className?: string;
}) {
  const obras = (await semaforoDe(quien)).filter((o) => !obraId || o.id === obraId);
  const varias = obras.length > 1;
  const filas = obras
    .flatMap((obra) => obra.contratistas.map((c) => ({ ...c, obra: obra.nombre })))
    .toSorted((a, b) => ORDEN[b.color] - ORDEN[a.color]);
  const cuenta = cuentaDelSemaforo(obras);
  return (
    <Tarjeta
      id="semaforo"
      titulo="Contratistas"
      cuenta={filas.length}
      detalle={cuenta.frase}
      className={className}
      accion={
        <Link href="/obras" className="inline-flex h-8 shrink-0 items-center rounded-full px-2 text-13 text-texto-suave hover:text-texto">
          {varias ? "Ver todas las obras" : "Ver el semáforo"}
        </Link>
      }
    >
      <ul>
        {filas.map((c) => (
          <li key={c.contratoMarcoId} className="grid gap-2 border-b border-borde py-3 last:border-b-0 @2xl:grid-cols-[6.5rem_minmax(0,1fr)_auto] @2xl:items-start">
            <Luz color={c.color} />
            <div className="min-w-0">
              <p className="font-medium">
                {c.contratista}
                {varias && <span className="font-normal text-texto-suave">, {c.obra}</span>}
              </p>
              <p className="mt-0.5 text-15 text-texto-suave">{c.motivo}</p>
            </div>
            {c.motivos[0] && (
              <Link href={c.motivos[0].href} className={cx(boton(c.color === "rojo" ? "principal" : "secundario", "chico"), "justify-self-start")}>
                Resolver
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Tarjeta>
  );
}

const ORDEN: Record<Color, number> = { rojo: 2, amarillo: 1, verde: 0 };
export type { ObraConSemaforo };
