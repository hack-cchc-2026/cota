import Link from "next/link";
import type { ReactNode } from "react";
import { cx, enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import type { CierreDelMes } from "@/lib/mes";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";
import { filasDelCalculo, partesDe, respaldoDe } from "@/app/_ui/retencion";
import { elPapel, estadoDePago, type EstadoDePago } from "@/app/_ui/estadoDePago";

/**
 * Lo que queda detenido del estado de pago, estimado por el agente: el monto y una línea que dice
 * de dónde sale («Estimación: el precio del contrato marco…»).
 */
export type Detenido = { monto: number; explicacion: string };

/** «hasta que llegue el certificado F30-1», «hasta que lleguen el certificado F30-1 y la planilla…». */
const hastaQueLleguen = (faltan: string[]) => {
  if (faltan.length === 0) return "hasta que se regularice";
  const papeles = faltan.map(elPapel);
  const lista = papeles.length === 1 ? papeles[0] : `${papeles.slice(0, -1).join(", ")} y ${papeles.at(-1)}`;
  return `${papeles.length === 1 ? "hasta que llegue" : "hasta que lleguen"} ${lista}`;
};

type Retencion = CierreDelMes["retenciones"][number];

const TARJETA = "relative overflow-hidden rounded-bloque border border-borde bg-superficie before:absolute before:inset-y-0 before:left-0 before:w-[3px]";
const parte = "text-13 font-medium text-texto-suave";

const dias = (n: number | null) => (n == null ? "Sin dato" : String(n));

const TONO_DEL_PAGO: Record<EstadoDePago["tono"], { barra: string; sello: string; nombre: string; punto: string }> = {
  mal: { barra: "before:bg-mal", sello: "bg-mal text-white", nombre: "No se cursa", punto: "bg-mal" },
  bien: { barra: "before:bg-bien", sello: "bg-bien-suave text-texto", nombre: "Se cursa", punto: "bg-bien" },
  espera: { barra: "before:bg-borde-fuerte", sello: "bg-hundido text-texto-suave", nombre: "En revisión", punto: "bg-borde-fuerte" },
};

/** El monto y la decisión, a mano: lo que se propone retener, quién lo decidió o el formulario para decidirlo. */
function Monto({ retencion, decidir }: { retencion: Retencion; decidir?: ReactNode }) {
  const pendiente = retencion.estado === "pendiente";
  const decide = pendiente && Boolean(decidir);
  const rotuloDelMonto = pendiente ? "Propongo retener" : retencion.estado === "aprobada" ? "Retenido" : "Retención rechazada";
  return (
    <div className={cx("@container rounded-fila px-4 py-3.5", decide ? "bg-primario-suave" : "bg-hundido")}>
      <p className={cx(parte, decide && "text-primario")}>{rotuloDelMonto}</p>
      <p className={cx("mt-0.5 text-34 font-medium tabular-nums", retencion.estado === "rechazada" && "text-texto-suave line-through")}>
        {retencion.monto == null ? "Sin monto" : pesos(retencion.monto)}
      </p>
      {pendiente ? (
        decidir ? (
          <>
            <p className="mt-1 text-13 text-texto-suave text-pretty">Yo solo la propongo: no se retiene nada hasta que la apruebes.</p>
            {decidir}
          </>
        ) : (
          <p className="mt-1 text-15 text-texto-suave">La decide el administrador de obra.</p>
        )
      ) : (
        <p className="mt-1 text-15 text-pretty">
          {retencion.estado === "aprobada" ? "Aprobada" : "Rechazada"}
          {retencion.decididaPor ? ` por ${retencion.decididaPor}` : ""}
          {retencion.decididaEn ? `, ${momentoCorto(retencion.decididaEn)}` : ""}.
          {retencion.motivoDecision && <span className="block text-texto-suave">Motivo: {retencion.motivoDecision}</span>}
        </p>
      )}
    </div>
  );
}

/** Cómo se llegó al monto, en filas, y el respaldo legal plegado. */
function Detalle({ retencion }: { retencion: Retencion }) {
  const { razon, calculo } = partesDe(retencion.fundamento);
  const { filas, notas } = filasDelCalculo(calculo);
  const { texto, respaldo, porConfirmar } = respaldoDe(razon);
  return (
    <>
      {filas.length > 0 && (
        <div className="mt-4">
          <h3 className={parte}>Cómo calculé el monto</h3>
          <table className="mt-1 w-full text-left">
            <tbody>
              {filas.map((fila, indice) => (
                <tr
                  key={`${fila.etiqueta}-${indice}`}
                  className={cx("border-b border-borde align-baseline", fila.total && "border-b-0 border-t-2 border-t-borde-fuerte")}
                >
                  <td className={cx("py-1.5 pr-4", fila.parte && "pl-4 text-texto-suave", fila.total && "font-medium")}>
                    {fila.etiqueta}
                    {fila.detalle && <span className="block text-13 text-texto-suave text-pretty">{fila.detalle}</span>}
                  </td>
                  <td
                    className={cx(
                      "py-1.5 text-right whitespace-nowrap tabular-nums",
                      fila.parte && "text-texto-suave",
                      fila.total && "text-19 font-medium",
                    )}
                  >
                    {fila.valor}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {notas.map((nota) => (
            <p key={nota} className="mt-2 text-13 text-texto-suave text-pretty">
              {nota}
            </p>
          ))}
        </div>
      )}
      {(texto.length > 0 || respaldo.length > 0) && (
        <details className="group mt-4 border-t border-borde pt-3">
          <summary className={cx(enlace, "flex min-h-9 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
            <span className="group-open:hidden">Ver mi razonamiento y el respaldo legal</span>
            <span className="hidden group-open:inline">Ocultar el razonamiento y el respaldo legal</span>
          </summary>
          <div className="mt-2 grid max-w-[72ch] gap-3 text-15 text-pretty">
            {texto.map((parrafo) => (
              <p key={parrafo} className="whitespace-pre-line">
                {parrafo}
              </p>
            ))}
            {respaldo.length > 0 && (
              <div>
                <h4 className={parte}>Respaldo legal{porConfirmar ? ", por confirmar con el abogado" : ""}</h4>
                <ul className="mt-1 grid gap-2">
                  {respaldo.map(({ texto: cita, enlace: fuente }) => (
                    <li key={cita} className="flex gap-2.5">
                      <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-borde-fuerte" />
                      <span>
                        {cita}
                        {fuente && (
                          <>
                            {" "}
                            <a href={fuente} target="_blank" rel="noreferrer" className={enlace}>
                              Abrir la fuente
                            </a>
                          </>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      )}
    </>
  );
}

/**
 * Lo primero que ve la constructora, en un solo bloque que se lee de arriba abajo: si puede pagar
 * este mes, cuánto se retiene y la decisión, los motivos en una lista, el cálculo en filas, el
 * respaldo legal plegado y, al final, qué lo libera.
 */
function EstadoDelPago({
  estado,
  motivos,
  retenciones,
  decidir,
  detenido,
  mes,
  faltan,
  analisis,
}: {
  estado: EstadoDePago;
  motivos: string[];
  retenciones: Retencion[];
  decidir?: (retencion: Retencion) => ReactNode;
  detenido?: Detenido | null;
  mes: string;
  faltan: string[];
  analisis?: string;
}) {
  const tono = TONO_DEL_PAGO[estado.tono];
  const [principal, ...otras] = retenciones;
  const decision = (retencion: Retencion) => (retencion.estado === "pendiente" ? decidir?.(retencion) : undefined);
  // «Se puede cursar cuando… Ahí vuelvo a cruzar…»: la primera frase es lo que importa; el resto, cómo sigue.
  const [libera, ...despues] = (estado.libera ?? "").split(/(?<=\.)\s+/);
  return (
    <section aria-labelledby="estado-de-pago" className={cx(TARJETA, tono.barra, "@container px-5 py-4")}>
      <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap", tono.sello)}>
        {tono.nombre}
      </span>
      <h2 id="estado-de-pago" className="mt-2 text-22 font-medium text-balance">
        {estado.titulo}
      </h2>
      {/* Solo se detiene algo cuando el pago no se cursa. */}
      {detenido && estado.tono === "mal" && (
        <div className="mt-2">
          <p className="text-19 text-pretty">
            Se detienen unos <span className="font-medium tabular-nums">{pesos(detenido.monto)}</span> del estado de pago de {mes}{" "}
            {hastaQueLleguen(faltan)}.
          </p>
          <p className="mt-0.5 text-13 text-texto-suave text-pretty">{detenido.explicacion}</p>
        </div>
      )}

      <div className={cx("mt-3 grid items-start gap-x-6 gap-y-4", principal && "@2xl:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]")}>
        <div>
          <h3 className={parte}>{estado.tono === "bien" ? "Por qué" : "Por qué no"}</h3>
          <ul className="mt-1.5 grid gap-1.5">
            {motivos.map((motivo) => (
              <li key={motivo} className="flex gap-2.5 text-pretty">
                <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 rounded-full", tono.punto)} />
                {motivo}
              </li>
            ))}
          </ul>
          {!principal && <p className="mt-3 text-15 text-texto-suave">{estado.retiene}</p>}
          {/* Sin una retención de este mes, el análisis mostraría un ejemplo que no es de esta obra. */}
          {analisis && retenciones.some(({ estado }) => estado === "pendiente" || estado === "aprobada") && (
            <Link href={analisis} className={cx(enlace, "mt-3 inline-block text-15")}>
              Ver el análisis de retención
            </Link>
          )}
        </div>
        {principal && <Monto retencion={principal} decidir={decision(principal)} />}
      </div>

      {principal && <Detalle retencion={principal} />}

      {otras.map((retencion) => (
        <div key={retencion.propuestaId} className="mt-5 border-t border-borde pt-4">
          <h3 className="font-medium">Otra retención de este mes</h3>
          <div className="mt-2 max-w-sm">
            <Monto retencion={retencion} decidir={decision(retencion)} />
          </div>
          <Detalle retencion={retencion} />
        </div>
      ))}

      {libera && (
        <p className="mt-4 border-t border-borde pt-3 text-15 text-pretty">
          <span className="font-medium">Qué lo libera: </span>
          {libera}
          {despues.length > 0 && <span className="text-texto-suave"> {despues.join(" ")}</span>}
        </p>
      )}
    </section>
  );
}

/**
 * El cierre de un mes para la constructora: primero la retención que espera una decisión,
 * después los días de cada trabajador, lo que no calza y los papeles. `decidir` recibe cada
 * retención pendiente y devuelve el formulario de quien puede decidirla.
 */
export function Mes({
  cierre,
  decidir,
  detenido,
  analisis,
}: {
  cierre: CierreDelMes;
  decidir?: (retencion: Retencion) => ReactNode;
  /** Cuánto del estado de pago queda detenido; lo calcula el agente, aquí solo se muestra. */
  detenido?: Detenido | null;
  /** El enlace al análisis de retención, solo para quien puede abrirlo. */
  analisis?: string;
}) {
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

  // Los motivos con nombre y número: qué papel falta, quién tiene días sin cotizar y el plazo.
  const motivos =
    estado.tono !== "mal"
      ? estado.porque
      : [
          ...cierre.faltan.map((papel) => `Falta ${elPapel(papel)}.`),
          ...personas
            .filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados)
            .map((p) => `${p.nombre}: ${cuantos(p.diasTrabajados, "día trabajado", "días trabajados")}, ${p.diasCotizados} cotizados.`),
          cierre.vencido
            ? `El plazo para entregar los papeles venció el ${fechaLarga(cierre.limite)}.`
            : `El plazo para entregar los papeles vence el ${fechaLarga(cierre.limite)}.`,
        ];

  return (
    <div className="mt-5 grid gap-3">
      <EstadoDelPago
        estado={estado}
        motivos={motivos}
        retenciones={enOrden}
        decidir={decidir}
        detenido={detenido}
        mes={mes}
        faltan={cierre.faltan}
        analisis={analisis}
      />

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
