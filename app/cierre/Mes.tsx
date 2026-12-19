import type { ReactNode } from "react";
import { enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Aviso, Cifras, Vacio } from "@/app/_ui/Pagina";
import type { CierreDelMes } from "@/lib/mes";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";

const NOMBRE_DE_ESTADO = { pendiente: "Por decidir", aprobada: "Aprobada", rechazada: "Rechazada" } as const;

const dias = (n: number | null) => (n == null ? "Sin dato" : String(n));

/**
 * El cierre de un mes, igual para la constructora y para el contratista: los papeles, los días
 * de cada trabajador, lo que no calza y la retención propuesta. `decidir` recibe cada retención
 * pendiente y devuelve los botones de quien puede decidirla.
 */
export function Mes({
  cierre,
  decidir,
}: {
  cierre: CierreDelMes;
  decidir?: (retencion: CierreDelMes["retenciones"][number]) => ReactNode;
}) {
  const { personas, observaciones, papeles, retenciones } = cierre;
  const mes = nombreDelMes(cierre.periodo);
  const noCalzan = personas.filter(
    (p) => p.diasCotizados == null || p.diasCotizados < p.diasTrabajados,
  ).length;

  return (
    <>
      {cierre.enRevision && (
        <Aviso tono="neutro" className="mt-7">
          El agente está leyendo los papeles de {mes} y cruzándolos con la asistencia.
        </Aviso>
      )}

      <section className="mt-7">
        <h2 className="text-16 font-semibold">Papeles entregados</h2>
        {papeles.length === 0 ? (
          <p className="mt-2 text-texto-suave">Todavía no se entrega ningún papel de {mes}.</p>
        ) : (
          <ul className="mt-2 border-y border-borde">
            {papeles.map((papel) => (
              <li key={papel.documentoId} className="flex flex-wrap justify-between gap-x-6 border-b border-borde py-2.5 last:border-b-0">
                <a href={`/documentos/${papel.documentoId}`} className={enlace}>
                  {papel.nombre}
                </a>
                <span className="text-13 text-texto-suave">
                  Subido {momentoCorto(papel.subidoEn)}. {papel.leido ? "Leído" : "Sin leer todavía"}
                </span>
              </li>
            ))}
          </ul>
        )}
        {cierre.faltan.length > 0 && (
          <p className="mt-2 text-13 text-texto-suave">
            Falta: {cierre.faltan.join(", ")}. El plazo para entregarlos es el {fechaLarga(cierre.limite)}
            {cierre.vencido ? ", y ya venció" : ""}.
          </p>
        )}
      </section>

      {personas.length > 0 && (
        <>
          <Cifras
            className="mt-7"
            cifras={[
              { rotulo: "Trabajaron en el mes", valor: personas.length },
              { rotulo: "Cotizados completos", valor: personas.length - noCalzan },
              { rotulo: "Con días sin cotizar", valor: noCalzan },
            ]}
          />
          <div className="mt-7 overflow-x-auto">
            <table className="w-full min-w-xl text-left">
              <thead className="text-13 text-texto-suave">
                <tr className="border-b border-borde-fuerte">
                  <th className="py-2 pr-4 font-medium">Trabajador</th>
                  <th className="py-2 pr-4 text-right font-medium">Días trabajados</th>
                  <th className="py-2 pr-4 text-right font-medium">Días cotizados</th>
                  <th className="py-2 pr-4 text-right font-medium">Días pagados</th>
                  <th className="py-2 text-right font-medium">Pagado</th>
                </tr>
              </thead>
              <tbody>
                {personas.map((p) => {
                  const falta = p.diasCotizados == null || p.diasCotizados < p.diasTrabajados;
                  return (
                    <tr key={p.asignacionId} className="border-b border-borde">
                      <td className="py-2.5 pr-4">
                        <a href={`/legajo/${p.asignacionId}`} className="font-medium hover:underline">
                          {p.nombre}
                        </a>
                        <span className="block text-13 text-texto-suave">{rutConPuntos(p.rut)}</span>
                        {p.diasQueNoCalzan != null && p.diasQueNoCalzan + (p.diasConfirmados ?? 0) > 0 && (
                          <span className={`block text-13 ${p.diasQueNoCalzan > 0 ? "font-medium text-mal" : "text-texto-suave"}`}>
                            {p.diasQueNoCalzan > 0
                              ? `Dice que ${p.diasQueNoCalzan === 1 ? "1 día no calza" : `${p.diasQueNoCalzan} días no calzan`}`
                              : `Confirmó ${p.diasConfirmados === 1 ? "1 día" : `${p.diasConfirmados} días`}`}
                          </span>
                        )}
                        {p.diasQueReclamaFaltantes != null && p.diasQueReclamaFaltantes > 0 && (
                          <span className="block text-13 font-medium text-mal">
                            {p.diasQueReclamaFaltantes === 1
                              ? "Dice que trabajó 1 día que no aparece"
                              : `Dice que trabajó ${p.diasQueReclamaFaltantes} días que no aparecen`}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{p.diasTrabajados}</td>
                      <td className={`py-2.5 pr-4 text-right tabular-nums ${falta ? "font-semibold text-mal" : ""}`}>
                        {p.diasCotizados == null ? "No aparece" : p.diasCotizados}
                      </td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{dias(p.diasPagados)}</td>
                      <td className="py-2.5 text-right tabular-nums">
                        {p.montoPagado == null ? "Sin dato" : pesos(p.montoPagado)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-13 text-texto-suave">
            Los días trabajados salen de la asistencia de la obra; los cotizados y pagados, de las planillas.
          </p>
        </>
      )}

      <section className="mt-7">
        <h2 className="text-16 font-semibold">Lo que no calza</h2>
        {observaciones.length === 0 ? (
          <div className="mt-2">
            <Vacio>
              {papeles.length === 0 || cierre.enRevision
                ? `El agente todavía no cruza ${mes}.`
                : `Nada: lo trabajado en ${mes} calza con lo cotizado.`}
            </Vacio>
          </div>
        ) : (
          <ul className="mt-2 border-y border-borde">
            {observaciones.map((o) => (
              <li key={o.id} className="border-b border-borde py-3 last:border-b-0">
                <p>{o.descripcion}</p>
                {o.arreglo && <p className="mt-1 text-13 text-texto-suave">{o.arreglo}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {retenciones.length > 0 && (
        <section className="mt-7">
          <h2 className="text-16 font-semibold">Retención del estado de pago</h2>
          <p className="mt-1 text-13 text-texto-suave">
            La propone el agente y la decide el administrador de obra. {cuantos(retenciones.length, "propuesta", "propuestas")} de {mes}.
          </p>
          <ul className="mt-3 space-y-4">
            {retenciones.map((r) => (
              <li key={r.propuestaId} className="rounded-fila border border-borde p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <p className="text-19 font-semibold tabular-nums">
                    {r.monto == null ? "Sin monto calculado" : pesos(r.monto)}
                  </p>
                  <p className="text-13 font-medium text-texto-suave">{NOMBRE_DE_ESTADO[r.estado]}</p>
                </div>
                <p className="mt-2 whitespace-pre-line text-texto-suave">{r.fundamento}</p>
                {r.estado !== "pendiente" && (
                  <p className="mt-3 text-13 text-texto-suave">
                    {NOMBRE_DE_ESTADO[r.estado]}
                    {r.decididaPor ? ` por ${r.decididaPor}` : ""}
                    {r.decididaEn ? `, ${momentoCorto(r.decididaEn)}` : ""}.
                    {r.motivoDecision ? ` Motivo: ${r.motivoDecision}` : ""}
                  </p>
                )}
                {r.estado === "pendiente" && decidir?.(r)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
