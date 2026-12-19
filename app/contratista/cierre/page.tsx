import { randomUUID } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Archivo } from "@/app/_ui/Archivo";
import { boton, campoEnLinea, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Iniciales, Tarjeta } from "@/app/_ui/Tarjeta";
import { FORMATOS_ACEPTADOS } from "@/lib/documentos";
import { cierreDelMes, mensajeDeFalla, PAPELES_DEL_CIERRE, periodoPedido, type CierreDelMes } from "@/lib/mes";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga, mesAnterior, nombreDelMes, pesos } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { enviarCierre } from "./acciones";

const TARJETA = "rounded-bloque border border-borde bg-superficie";
const REJILLA = "grid grid-cols-[auto_auto_1fr] items-center gap-x-5 @2xl:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_9.5rem]";

type Retencion = CierreDelMes["retenciones"][number];
type Persona = CierreDelMes["personas"][number];

const ESTADO_DE_RETENCION = {
  aprobada: { nombre: "Aprobada", clase: "bg-mal text-white" },
  pendiente: { nombre: "Por decidir", clase: "bg-ojo-suave text-texto" },
  rechazada: { nombre: "Rechazada", clase: "bg-hundido text-texto-suave" },
} as const;

const suma = (retenciones: Retencion[]) => retenciones.reduce((total, { monto }) => total + (monto ?? 0), 0);
// Días trabajados que no aparecen cotizados. Quien no aparece en la planilla debe todos sus días.
const sinCotizar = ({ diasTrabajados, diasCotizados }: Persona) => Math.max(0, diasTrabajados - (diasCotizados ?? 0));

// El fundamento del agente trae el razonamiento y, aparte, el cálculo línea por línea.
function partesDe(fundamento: string) {
  const [razon = "", calculo] = fundamento.split(/\n\s*Cálculo:\s*\n/);
  return { razon: razon.trim(), calculo: calculo ? calculo.split("\n").map((linea) => linea.trim()).filter(Boolean) : [] };
}

/** Lo primero que tiene que leer el contratista de un mes: qué arriesga y por qué. */
function estadoDe(cierre: CierreDelMes, mes: string) {
  const { retenciones, faltan, observaciones, personas } = cierre;
  const aprobadas = retenciones.filter(({ estado }) => estado === "aprobada");
  const pendientes = retenciones.filter(({ estado }) => estado === "pendiente");
  const conDiferencia = personas.filter((persona) => sinCotizar(persona) > 0).length;
  const porCorregir = observaciones.length;
  const papeles = cuantos(faltan.length, "papel", "papeles");

  if (aprobadas.length > 0) {
    const [primera] = aprobadas;
    return {
      marca: "before:bg-mal",
      punto: "bg-mal",
      titulo: `Se retienen ${pesos(suma(aprobadas))} de tu estado de pago`,
      detalle: `La aprobó ${primera?.decididaPor ?? "el administrador de obra"}${primera?.decididaEn ? `, ${momentoCorto(primera.decididaEn)}` : ""}. ${
        porCorregir > 0
          ? `Todavía ${porCorregir === 1 ? "queda 1 cosa" : `quedan ${porCorregir} cosas`} sin corregir en los papeles de ${mes}.`
          : `En los papeles de ${mes} que entregaste no queda nada sin corregir.`
      }`,
    };
  }
  if (pendientes.length > 0)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: `El agente propuso retener ${pesos(suma(pendientes))} de tu estado de pago`,
      detalle: "Lo decide el administrador de obra. Si entregas los papeles corregidos, el agente vuelve a cruzar el mes.",
    };
  if (faltan.length > 0 && cierre.vencido)
    return {
      marca: "before:bg-mal",
      punto: "bg-mal",
      titulo: `${faltan.length === 1 ? "Falta" : "Faltan"} ${papeles} y el plazo venció el ${fechaLarga(cierre.limite)}`,
      detalle: "Entrégalos ahora. Sin ellos el agente no puede comprobar que los días trabajados están cotizados, y puede proponer una retención.",
    };
  if (faltan.length > 0)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo: `${faltan.length === 1 ? "Falta" : "Faltan"} ${papeles}. Se entregan hasta el ${fechaLarga(cierre.limite)}`,
      detalle: "Con los papeles entregados, el agente comprueba que los días trabajados están cotizados.",
    };
  if (cierre.enRevision)
    return {
      marca: "",
      punto: "border-[1.5px] border-texto-tenue border-r-transparent",
      titulo: "El agente está cruzando los papeles con la asistencia",
      detalle: "El resultado aparece aquí cuando termine.",
    };
  if (porCorregir > 0 || conDiferencia > 0)
    return {
      marca: "before:bg-ojo",
      punto: "bg-ojo",
      titulo:
        conDiferencia > 0
          ? `${cuantos(conDiferencia, "persona tiene", "personas tienen")} días trabajados sin cotizar`
          : `${porCorregir === 1 ? "Hay 1 cosa" : `Hay ${porCorregir} cosas`} que no calza${porCorregir === 1 ? "" : "n"} en los papeles`,
      detalle: "Corrígelo antes de que el agente proponga una retención del estado de pago.",
    };
  return {
    marca: "before:bg-bien",
    punto: "bg-bien",
    titulo: `Lo trabajado en ${mes} calza con lo cotizado`,
    detalle: "No hay nada que corregir.",
  };
}

export default async function CierreDelContratista({ searchParams }: PageProps<"/contratista/cierre">) {
  const sesion = await exigirUsuario("contratista");
  const { contrato, periodo: pedido, falla } = await searchParams;
  const periodo = periodoPedido(pedido);
  const contratoMarcoId = typeof contrato === "string" && contrato ? contrato : undefined;
  const cierre = await cierreDelMes(alcance(sesion.quien), periodo, contratoMarcoId);
  if (!cierre && contratoMarcoId) notFound();

  if (!cierre) {
    return (
      <Marco sesion={sesion}>
        <Encabezado titulo="Cierre de mes" />
        <div className="mt-7">
          <Vacio>Para cerrar un mes necesitas un contrato marco con una constructora. Todavía no tienes ninguno.</Vacio>
        </div>
      </Marco>
    );
  }

  const mes = nombreDelMes(periodo);
  const mensaje = mensajeDeFalla(falla);
  const estado = estadoDe(cierre, mes);
  const { personas, observaciones, papeles, retenciones } = cierre;
  const enOrden = personas.toSorted((a, b) => sinCotizar(b) - sinCotizar(a));
  const conPago = personas.some(({ montoPagado }) => montoPagado != null);
  const entregas = PAPELES_DEL_CIERRE.map((papel) => ({
    ...papel,
    veces: papeles.filter(({ tipo }) => tipo === papel.tipo).length,
  }));

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado titulo="Cierre de mes" estado={`${conMayuscula(mes)} en ${cierre.marco.obra.nombre}.`}>
        <form method="get" className="flex flex-wrap items-center gap-2">
          {cierre.contratos.length > 1 && (
            <select name="contrato" aria-label="Contrato marco" defaultValue={cierre.marco.id} className={campoEnLinea}>
              {cierre.contratos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.obra.nombre}
                  {c.faena ? `, ${c.faena}` : ""}
                </option>
              ))}
            </select>
          )}
          <input
            type="month"
            name="periodo"
            aria-label="Mes"
            defaultValue={periodo}
            max={mesAnterior(fechaEnChile())}
            className={campoEnLinea}
          />
          <button className={boton("secundario")}>Ver ese mes</button>
        </form>
      </Encabezado>

      {mensaje && (
        <Aviso tono="mal" className="mt-6">
          {mensaje}
        </Aviso>
      )}

      <section
        className={cx(
          TARJETA,
          "relative mt-6 overflow-hidden px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
          estado.marca,
        )}
      >
        <h2 className="flex items-baseline gap-2.5 text-22 font-medium text-balance">
          <span aria-hidden className={cx("size-2.5 shrink-0 -translate-y-0.5 rounded-full", estado.punto)} />
          {estado.titulo}
        </h2>
        <p className="mt-1 max-w-[80ch] text-texto-suave">{estado.detalle}</p>
      </section>

      <div className="mt-4 grid items-start gap-4 @5xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <Tarjeta
            id="dias"
            titulo="Días trabajados contra días cotizados"
            detalle="Los trabajados salen de la asistencia de la obra; los cotizados, de tu planilla."
          >
            {personas.length === 0 ? (
              <p className="pb-3 text-texto-suave">
                {papeles.length === 0
                  ? `El agente cruza ${mes} cuando entregues la planilla de cotizaciones.`
                  : cierre.enRevision
                    ? "El agente todavía está leyendo los papeles."
                    : `No hay días registrados de tu gente en ${mes}.`}
              </p>
            ) : (
              <div role="table" className="pb-1">
                <div role="row" className={cx(REJILLA, "hidden border-b border-borde pb-2 text-13 text-texto-suave @2xl:grid")}>
                  <span role="columnheader">Trabajador</span>
                  <span role="columnheader" className="text-right">
                    Trabajados
                  </span>
                  <span role="columnheader" className="text-right">
                    Cotizados
                  </span>
                  <span role="columnheader">Diferencia</span>
                </div>
                {enOrden.map((persona) => {
                  const faltan = sinCotizar(persona);
                  return (
                    <div key={persona.asignacionId} role="row" className={cx(REJILLA, "gap-y-1 border-b border-borde py-3 last:border-b-0")}>
                      <div role="cell" className="col-span-3 flex min-w-0 items-center gap-3 @2xl:col-span-1">
                        <Iniciales nombre={persona.nombre} />
                        <span className="min-w-0">
                          <Link href={`/legajo/${persona.asignacionId}`} className={`block truncate font-medium ${enlace}`}>
                            {persona.nombre}
                          </Link>
                          <span className="block text-13 text-texto-suave">
                            {rutConPuntos(persona.rut)}
                            {conPago && persona.montoPagado != null ? `. Pagado ${pesos(persona.montoPagado)}` : ""}
                          </span>
                        </span>
                      </div>
                      <p role="cell" className="tabular-nums @2xl:text-right">
                        <span className="text-texto-tenue @2xl:hidden">Trabajados: </span>
                        {persona.diasTrabajados}
                      </p>
                      <p role="cell" className={cx("tabular-nums @2xl:text-right", faltan > 0 && "font-medium text-mal")}>
                        <span className="font-normal text-texto-tenue @2xl:hidden">Cotizados: </span>
                        {persona.diasCotizados == null ? "No aparece" : persona.diasCotizados}
                      </p>
                      <p role="cell" className="justify-self-end @2xl:justify-self-start">
                        {faltan > 0 ? (
                          <span className="inline-flex h-6 items-center rounded-full bg-mal px-2.5 text-13 font-medium text-white">
                            {faltan === 1 ? "Falta 1 día" : `Faltan ${faltan} días`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-15 text-texto-suave">
                            <span aria-hidden className="size-2 rounded-full bg-bien" />
                            Calza
                          </span>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </Tarjeta>

          <Tarjeta id="no-calza" titulo="Lo que no calza" cuenta={observaciones.length}>
            {observaciones.length === 0 ? (
              <p className="pb-3 text-texto-suave">
                {papeles.length === 0 || cierre.enRevision
                  ? `El agente todavía no cruza ${mes}.`
                  : `Nada: lo trabajado en ${mes} calza con lo cotizado.`}
              </p>
            ) : (
              <ul>
                {observaciones.map((observacion) => (
                  <li key={observacion.id} className="border-b border-borde py-3.5 last:border-b-0">
                    <p className="flex gap-2.5">
                      <span
                        aria-hidden
                        className={cx("mt-[0.5em] size-2 shrink-0 rounded-full", observacion.gravedad === "no_apto" ? "bg-mal" : "bg-ojo")}
                      />
                      <span className="max-w-[72ch]">{observacion.descripcion}</span>
                    </p>
                    {observacion.arreglo && (
                      <div className="mt-2.5 ml-[1.125rem] rounded-fila bg-primario-suave px-4 py-3">
                        <p className="text-13 font-medium text-primario">Cómo se corrige</p>
                        <p className="mt-0.5">{observacion.arreglo.replace(/^Pedir (al contratista )?/i, "Sube ")}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        </div>

        <div className="grid min-w-0 gap-4">
          <Tarjeta
            id="papeles"
            titulo={`Papeles de ${mes}`}
            detalle={`Se entregan hasta el ${fechaLarga(cierre.limite)}${cierre.vencido ? ": el plazo ya venció" : ""}.`}
          >
            <form action={enviarCierre} className="space-y-2.5 pt-1 pb-3">
              <input type="hidden" name="envio" value={randomUUID()} />
              <input type="hidden" name="contratoMarcoId" value={cierre.marco.id} />
              <input type="hidden" name="periodo" value={periodo} />
              {entregas.map((papel) => (
                <Archivo
                  key={papel.campo}
                  name={papel.campo}
                  nombre={papel.nombre}
                  estado={papel.veces > 0 ? "cargado" : papel.obligatorio ? "falta" : "opcional"}
                  detalle={
                    papel.veces > 1
                      ? `Entregado ${papel.veces} veces. Vale el último.`
                      : papel.veces === 1
                        ? "Entregado"
                        : papel.obligatorio
                          ? "Falta"
                          : "Si la tienes. Sirve para comparar lo pagado."
                  }
                  accept={FORMATOS_ACEPTADOS}
                />
              ))}
              <div className="pt-2">
                <button className={boton("principal")}>Entregar</button>
                <p className="mt-3 text-13 text-texto-suave">
                  Puedes subirlos de a uno. Si subes una planilla corregida, el agente vuelve a cruzar el mes.
                </p>
              </div>
            </form>
            {papeles.length > 0 && (
              <ul className="border-t border-borde py-1">
                {papeles.map((papel) => (
                  <li key={papel.documentoId} className="flex flex-wrap items-baseline justify-between gap-x-4 py-1.5 text-15">
                    <a href={`/documentos/${papel.documentoId}`} className={enlace}>
                      {papel.nombre}
                    </a>
                    <span className="text-13 text-texto-suave">
                      {momentoCorto(papel.subidoEn)}. {papel.leido ? "Leído por el agente" : "Sin leer todavía"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>

          {retenciones.length > 0 && (
            <Tarjeta
              id="retencion"
              titulo="Retención del estado de pago"
              detalle="La propone el agente y la decide el administrador de obra."
            >
              <ul>
                {retenciones.map((retencion) => {
                  const { razon, calculo } = partesDe(retencion.fundamento);
                  const cualEstado = ESTADO_DE_RETENCION[retencion.estado];
                  return (
                    <li key={retencion.propuestaId} className="border-b border-borde py-3.5 last:border-b-0">
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <p className="text-28 font-medium tabular-nums">
                          {retencion.monto == null ? "Sin monto" : pesos(retencion.monto)}
                        </p>
                        <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium", cualEstado.clase)}>
                          {cualEstado.nombre}
                        </span>
                      </div>
                      {retencion.estado !== "pendiente" && (
                        <p className="mt-1 text-13 text-texto-suave">
                          {cualEstado.nombre}
                          {retencion.decididaPor ? ` por ${retencion.decididaPor}` : ""}
                          {retencion.decididaEn ? `, ${momentoCorto(retencion.decididaEn)}` : ""}.
                          {retencion.motivoDecision ? ` Motivo: ${retencion.motivoDecision}` : ""}
                        </p>
                      )}
                      {calculo.length > 0 && (
                        <ul className="mt-3 space-y-1.5 rounded-fila bg-hundido px-4 py-3 text-15">
                          {calculo.map((linea) => (
                            <li key={linea}>{linea}</li>
                          ))}
                        </ul>
                      )}
                      <details className="group mt-2.5">
                        <summary className="cursor-pointer list-none text-15 text-primario [&::-webkit-details-marker]:hidden">
                          <span className="group-open:hidden">Ver por qué la propuso el agente</span>
                          <span className="hidden group-open:inline">Ocultar</span>
                        </summary>
                        <p className="mt-2 whitespace-pre-line text-15 text-texto-suave">{razon}</p>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </Tarjeta>
          )}
        </div>
      </div>
    </Marco>
  );
}
