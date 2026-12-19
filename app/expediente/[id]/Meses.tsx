import Link from "next/link";
import { conMayuscula, rutConPuntos } from "@/app/_ui/formato";
import { Estado } from "@/app/_ui/Veredicto";
import type { EstadoDelMes, Expediente } from "@/lib/expediente";
import { nombreDelMes } from "@/lib/reglas";

const ESTADO: Record<EstadoDelMes, { punto: string; nombre: string }> = {
  al_dia: { punto: "bg-bien", nombre: "Al día" },
  dias_sin_cotizar: { punto: "bg-mal", nombre: "Días sin cotizar" },
  sin_cotizaciones: { punto: "bg-mal", nombre: "No aparece en las cotizaciones" },
};

/** Los meses ya cerrados: por trabajador, los días que trabajó contra los que se le cotizaron y pagaron. */
export function Meses({ meses, className }: { meses: Expediente["meses"]; className?: string }) {
  if (meses.length === 0) return null;
  const periodos = [...new Set(meses.map(({ periodo }) => periodo))];
  return (
    <section className={className} aria-labelledby="por-mes">
      <h2 id="por-mes" className="text-19 font-medium">
        Por mes
      </h2>
      <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
        Los días que cada persona trabajó según la asistencia, contra los que su empleador le cotizó y le pagó.
      </p>
      {periodos.map((periodo) => (
        <div key={periodo} className="mt-5 overflow-x-auto">
          <table className="w-full min-w-xl text-left">
            <caption className="pb-2 text-left font-medium">{conMayuscula(nombreDelMes(periodo))}</caption>
            <thead className="text-13 text-texto-suave">
              <tr className="border-b border-borde-fuerte">
                <th className="py-2 pr-4 font-medium">Trabajador</th>
                <th className="py-2 pr-4 text-right font-medium">Días trabajados</th>
                <th className="py-2 pr-4 text-right font-medium">Días cotizados</th>
                <th className="py-2 pr-4 text-right font-medium">Días pagados</th>
                <th className="py-2 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {meses
                .filter((mes) => mes.periodo === periodo)
                .map((mes) => (
                  <tr key={mes.asignacionId} className="border-b border-borde">
                    <td className="py-2.5 pr-4">
                      <Link href={`/legajo/${mes.asignacionId}`} className="font-medium hover:underline">
                        {mes.trabajador.nombre}
                      </Link>
                      <span className="block text-13 text-texto-suave">
                        {mes.trabajador.rut ? `${rutConPuntos(mes.trabajador.rut)}, ` : ""}
                        {mes.contratista}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{mes.diasTrabajados}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{mes.diasCotizados ?? "No aparece"}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{mes.diasPagados ?? "No aparece"}</td>
                    <td className="py-2.5">
                      <Estado punto={ESTADO[mes.estado].punto}>{ESTADO[mes.estado].nombre}</Estado>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ))}
      <p className="mt-3 text-13 text-texto-suave">
        El detalle de cada mes, con sus papeles y lo que observó el agente, está en{" "}
        <Link href="/cierre" className="underline">
          Cierre de mes
        </Link>
        .
      </p>
    </section>
  );
}
