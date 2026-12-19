import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { casosDe } from "@/lib/casos";
import type { Quien } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { cx, enlace } from "./estilos";

/**
 * Lo que el agente lleva y cierra, en una línea arriba del inicio: que se vea que sigue los casos
 * hasta el final, no solo que avisa.
 */
export async function CuentaDeCasos({ quien, className }: { quien: Quien; className?: string }) {
  const [abiertos, cerrados] = await Promise.all([casosDe(quien), casosDe(quien, { cerrados: true })]);
  const mes = fechaEnChile().slice(0, 7);
  const delMes = cerrados.filter(({ cerradoEn }) => cerradoEn && fechaEnChile(cerradoEn).slice(0, 7) === mes).length;
  const escalados = abiertos.filter(({ estado }) => estado === "escalado").length;
  const tuyos = abiertos.filter(({ puedeDecidir }) => puedeDecidir).length;
  if (abiertos.length === 0 && delMes === 0) return null;

  const resto = [
    abiertos.length === 1 ? "1 sigue abierto" : `${abiertos.length} siguen abiertos`,
    escalados > 0 && (escalados === 1 ? "1 está escalado" : `${escalados} están escalados`),
    tuyos > 0 && (tuyos === 1 ? "1 espera tu aprobación" : `${tuyos} esperan tu aprobación`),
  ].filter(Boolean) as string[];

  return (
    <p className={cx("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-bloque border border-borde bg-superficie px-4 py-3 text-15", className)}>
      <CircleCheck size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-bien" />
      <span className="min-w-0 flex-1 basis-72">
        <span className="font-medium">
          El agente cerró {delMes === 1 ? "1 caso" : `${delMes} casos`} este mes.
        </span>{" "}
        <span className="text-texto-suave">
          {resto.length === 1 ? resto[0] : `${resto.slice(0, -1).join(", ")} y ${resto.at(-1)}`}.
        </span>
      </span>
      <Link href="/casos" className={cx(enlace, "shrink-0")}>
        Ver los casos
      </Link>
    </p>
  );
}
