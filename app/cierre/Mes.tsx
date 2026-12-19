import type { ReactNode } from "react";
import { cx, enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { CierreDelMes } from "@/lib/mes";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";
import { partesDe } from "@/app/_ui/retencion";
import { estadoDePago, type EstadoDePago } from "@/app/_ui/estadoDePago";

type Retencion = CierreDelMes["retenciones"][number];

const TARJETA = "relative overflow-hidden rounded-bloque border border-borde bg-superficie before:absolute before:inset-y-0 before:left-0 before:w-[3px]";
const ESTADO = {
  pendiente: { nombre: "Espera tu decisión", deOtro: "Por decidir", sello: "bg-ojo-suave text-texto", barra: "before:bg-ojo" },
  aprobada: { nombre: "Aprobada", deOtro: "Aprobada", sello: "bg-bien-suave text-texto", barra: "before:bg-bien" },
  rechazada: { nombre: "Rechazada", deOtro: "Rechazada", sello: "bg-hundido text-texto-suave", barra: "before:bg-borde-fuerte" },
} as const;
const parte = "text-13 font-medium text-texto-suave";

const dias = (n: number | null) => (n == null ? "Sin dato" : String(n));

const TONO_DEL_PAGO: Record<EstadoDePago["tono"], { barra: string; sello: string; nombre: string }> = {
  mal: { barra: "before:bg-mal", sello: "bg-mal text-white", nombre: "No se cursa" },
  bien: { barra: "before:bg-bien", sello: "bg-bien-suave text-texto", nombre: "Se cursa" },
  espera: { barra: "before:bg-borde-fuerte", sello: "bg-hundido text-texto-suave", nombre: "En revisión" },
};

/** Lo primero que ve la constructora: si puede pagar este mes, por qué no, cuánto se retiene y qué lo libera. */
function EstadoDelPago({ estado }: { estado: EstadoDePago }) {
  const tono = TONO_DEL_PAGO[estado.tono];
  const filas: [string, ReactNode][] = [
    ["Por qué", estado.porque.length === 1 ? estado.porque[0] : (
      <ul className="grid gap-0.5">
        {estado.porque.map((razon) => (
          <li key={razon}>{razon}</li>
        ))}
      </ul>
    )],
    ["Cuánto se retiene", estado.retiene],
    ...(estado.libera ? [["Qué lo libera", estado.libera] as [string, ReactNode]] : []),
  ];
  return (
    <section aria-labelledby="estado-de-pago" className={cx(TARJETA, tono.barra, "px-5 py-4")}>
      <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap", tono.sello)}>
        {tono.nombre}
      </span>
      <h2 id="estado-de-pago" className="mt-2 text-22 font-medium text-balance">
        {estado.titulo}
      </h2>
      <dl className="mt-3 grid gap-x-6 gap-y-2.5 border-t border-borde pt-3 @2xl:grid-cols-[10rem_minmax(0,1fr)]">
        {filas.map(([rotulo, valor]) => (
          <div key={rotulo} className="contents">
            <dt className={parte}>{rotulo}</dt>
            <dd className="-mt-2 text-pretty @2xl:mt-0">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * La retención que propone el agente, con la forma de un caso: cuánto, por qué, cómo se calculó
 * y la decisión. `decidir` devuelve el formulario de quien puede decidirla; sin él, se dice
 * quién la decide.
 */
function TarjetaDeRetencion({ retencion, mes, decidir }: { retencion: Retencion; mes: string; decidir?: ReactNode }) {
  const { razon, calculo } = partesDe(retencion.fundamento);
  const estado = ESTADO[retencion.estado];
  const pendiente = retencion.estado === "pendiente";
  return (
    <article aria-labelledby={`retencion-${retencion.propuestaId}`} className={cx(TARJETA, estado.barra, "@container")}>
      <header className="px-5 pt-4">
        <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap", estado.sello)}>
          {pendiente && !decidir ? estado.deOtro : estado.nombre}
        </span>
        <h2 id={`retencion-${retencion.propuestaId}`} className="mt-2 text-22 font-medium text-balance">
          {retencion.monto == null
            ? `${pendiente ? "Propongo" : "Propuse"} una retención del estado de pago de ${mes}, sin monto calculado`
            : `${pendiente ? "Propongo" : "Propuse"} retener ${pesos(retencion.monto)} del estado de pago de ${mes}`}
        </h2>
      </header>

      <div className="grid gap-x-8 gap-y-4 px-5 py-4 @3xl:grid-cols-2">
        <div>
          <h3 className={parte}>Por qué</h3>
          <p className="mt-1 max-w-[60ch] whitespace-pre-line">{razon}</p>
        </div>
        {calculo.length > 0 && (
          <div>
            <h3 className={parte}>Cómo calculé el monto</h3>
            <ul className="mt-1">
              {calculo.map((linea) => (
                <li key={linea} className="border-b border-borde py-1.5 text-15 tabular-nums last:border-b-0">
                  {linea}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {pendiente && decidir && (
        <div className="mx-5 mb-4 rounded-fila bg-primario-suave px-4 py-3.5">
          <h3 className="text-13 font-medium text-primario">Tú decides</h3>
          {decidir}
        </div>
      )}

      <p className="border-t border-borde px-5 py-3 text-15 text-texto-suave">
        {pendiente ? (
          decidir ? (
            "Yo solo la propongo: no retengo nada por mi cuenta. Si la apruebas, queda registrada con tu nombre."
          ) : (
            "La decide el administrador de obra."
          )
        ) : (
          <>
            <span className="font-medium text-texto">
              {estado.nombre}
              {retencion.decididaPor ? ` por ${retencion.decididaPor}` : ""}
              {retencion.decididaEn ? `, ${momentoCorto(retencion.decididaEn)}` : ""}.
            </span>
            {retencion.motivoDecision ? ` Motivo: ${retencion.motivoDecision}` : ""}
          </>
        )}
      </p>
    </article>
  );
}

/**
 * El cierre de un mes para la constructora: primero la retención que espera una decisión,
 * después los días de cada trabajador, lo que no calza y los papeles. `decidir` recibe cada
 * retención pendiente y devuelve el formulario de quien puede decidirla.
 */
export function Mes({ cierre, decidir }: { cierre: CierreDelMes; decidir?: (retencion: Retencion) => ReactNode }) {
  const { personas, observaciones, papeles, retenciones } = cierre;
  const mes = nombreDelMes(cierre.periodo);
  const noCalzan = personas.filter((p) => p.diasCotizados == null || p.diasCotizados < p.diasTrabajados).length;
  // Lo que espera una decisión va arriba; lo ya decidido, después.
  const enOrden = [...retenciones].sort((a, b) => Number(a.estado !== "pendiente") - Number(b.estado !== "pendiente"));
  const estado = estadoDePago({
    mes,
    contratista: cierre.marco.contratista.razonSocial,
    faltan: cierre.faltan,
    personas: personas.length,
    // Sin planilla de cotizaciones no hay días cotizados que comparar: eso ya lo dice el papel que falta.
    sinCotizar: personas.filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados).length,
    enRevision: cierre.enRevision,
    vencido: cierre.vencido,
    limite: fechaLarga(cierre.limite),
    retenciones,
  });

  return (
    <div className="mt-5 grid gap-3">
      <EstadoDelPago estado={estado} />

      {enOrden.map((retencion) => (
        <TarjetaDeRetencion
          key={retencion.propuestaId}
          retencion={retencion}
          mes={mes}
          decidir={retencion.estado === "pendiente" ? decidir?.(retencion) : undefined}
        />
      ))}

      <Tarjeta
        id="dias"
        titulo="Días trabajados contra días cotizados"
        punto={personas.length === 0 ? undefined : noCalzan > 0 ? "bg-mal" : "bg-bien"}
        detalle={
          personas.length === 0
            ? `Nadie registra asistencia en ${mes}.`
            : noCalzan === 0
              ? `${cuantos(personas.length, "persona trabajó", "personas trabajaron")} en ${mes} y todos sus días aparecen cotizados.`
              : `${cuantos(personas.length, "persona trabajó", "personas trabajaron")} en ${mes}: ${noCalzan === 1 ? "1 tiene" : `${noCalzan} tienen`} días sin cotizar.`
        }
      >
        {personas.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-xl text-left">
                <thead className="text-13 text-texto-suave">
                  <tr className="border-y border-borde">
                    <th className="py-2 pr-4 font-medium">Trabajador</th>
                    <th className="py-2 pr-4 text-right font-medium">Trabajados</th>
                    <th className="py-2 pr-4 text-right font-medium">Cotizados</th>
                    <th className="py-2 pr-4 text-right font-medium">Pagados</th>
                    <th className="py-2 text-right font-medium">Pagado</th>
                  </tr>
                </thead>
                <tbody>
                  {personas.map((p) => {
                    const falta = p.diasCotizados == null || p.diasCotizados < p.diasTrabajados;
                    return (
                      <tr key={p.asignacionId} className="border-b border-borde last:border-b-0">
                        <td className="py-2.5 pr-4">
                          <a href={`/legajo/${p.asignacionId}`} className="font-medium hover:underline">
                            {p.nombre}
                          </a>
                          <span className="block text-13 text-texto-suave">{rutConPuntos(p.rut)}</span>
                          {p.diasQueNoCalzan != null && p.diasQueNoCalzan + (p.diasConfirmados ?? 0) > 0 && (
                            <span className={cx("block text-13", p.diasQueNoCalzan > 0 ? "font-medium text-mal" : "text-texto-suave")}>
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
                        <td className={cx("py-2.5 pr-4 text-right tabular-nums", falta && "font-medium text-mal")}>
                          {p.diasCotizados == null ? "No aparece" : p.diasCotizados}
                        </td>
                        <td className="py-2.5 pr-4 text-right tabular-nums">{dias(p.diasPagados)}</td>
                        <td className="py-2.5 text-right tabular-nums">{p.montoPagado == null ? "Sin dato" : pesos(p.montoPagado)}</td>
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
      </Tarjeta>

      <div className="grid gap-3 @4xl:grid-cols-2">
        <Tarjeta id="no-calza" titulo="Lo que no calza" cuenta={observaciones.length || undefined}>
          {observaciones.length === 0 ? (
            <p className="text-texto-suave">
              {papeles.length === 0 || cierre.enRevision
                ? `Todavía no cruzo ${mes}: faltan los papeles del mes.`
                : `Nada: lo trabajado en ${mes} calza con lo cotizado.`}
            </p>
          ) : (
            <ul>
              {observaciones.map((o) => (
                <li key={o.id} className="flex gap-3 border-b border-borde py-2.5 last:border-b-0">
                  <span aria-hidden className="mt-[0.5em] size-2 shrink-0 rounded-full bg-ojo" />
                  <div className="min-w-0">
                    <p>{o.descripcion}</p>
                    {o.arreglo && <p className="mt-0.5 text-13 text-texto-suave">{o.arreglo}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta
          id="papeles"
          titulo="Papeles del mes"
          detalle={`El plazo para entregarlos es el ${fechaLarga(cierre.limite)}${cierre.vencido && cierre.faltan.length > 0 ? ", y ya venció" : ""}.`}
        >
          <ul>
            {cierre.faltan.map((papel) => (
              <li key={papel} className="flex items-center gap-3 border-b border-borde py-2.5 last:border-b-0">
                <span aria-hidden className={cx("size-2 shrink-0 rounded-full", cierre.vencido ? "bg-mal" : "bg-ojo")} />
                <span className="min-w-0 flex-1">{papel}</span>
                <span className="text-13 text-texto-suave">Sin entregar</span>
              </li>
            ))}
            {papeles.map((papel) => (
              <li key={papel.documentoId} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-borde py-2.5 last:border-b-0">
                <span aria-hidden className="size-2 shrink-0 rounded-full bg-bien" />
                <a href={`/documentos/${papel.documentoId}`} className={cx(enlace, "min-w-0 flex-1")}>
                  {papel.nombre}
                </a>
                <span className="text-13 text-texto-suave">
                  {momentoCorto(papel.subidoEn)}. {papel.leido ? "Leído" : "Sin leer todavía"}
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
    </div>
  );
}
