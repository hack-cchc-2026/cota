import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { boton, cx } from "@/app/_ui/estilos";
import { NOMBRE_DE_INGRESO, NOMBRE_DE_VEREDICTO, cuantos, rutConPuntos } from "@/app/_ui/formato";
import { carpetaDeFiscalizacion, fechaDeDocumento, type CarpetaDeFiscalizacion } from "@/lib/fiscalizacion";
import { esPeriodoCerrable, periodoPedido } from "@/lib/mes";
import { mesAnterior, nombreDelMes, pesos } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { Imprimir } from "../Imprimir";

const conAño = new Intl.DateTimeFormat("es-CL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});
const soloDia = new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Santiago" });
const momento = (fecha: Date) => conAño.format(fecha).replace(",", "");
const dia = (fecha: Date) => soloDia.format(fecha);

const ESTADO_DE_PAPEL = {
  al_dia: "Al día",
  falta: "Falta",
  sin_firma: "Sin firma",
  con_observacion: "Con observación",
  en_revision: "En revisión",
} as const;

const ESTADO_DE_CASO: Record<string, string> = {
  abierto: "Abierto",
  esperando_aprobacion: "Espera una aprobación",
  esperando_respuesta: "Espera una respuesta",
  escalado: "Escalado",
  cerrado: "Cerrado",
};

const TIPO_DE_AVISO: Record<string, string> = { aviso: "Aviso", recordatorio: "Recordatorio", escalamiento: "Escalamiento" };

type Persona = CarpetaDeFiscalizacion["contratistas"][number]["personas"][number];

export default async function CarpetaDeFiscalizacionPage({ params, searchParams }: PageProps<"/fiscalizacion/[obra]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { obra } = await params;
  const consulta = await searchParams;
  const periodo = periodoPedido(consulta.mes);
  const contratoMarcoId = typeof consulta.contratista === "string" ? consulta.contratista : undefined;
  // La función vuelve a revisar el rol y el alcance: sin permiso o sin la obra, no hay carpeta.
  const carpeta = await carpetaDeFiscalizacion(sesion.quien, obra, { periodo, contratoMarcoId });
  if (!carpeta || (contratoMarcoId && carpeta.contratistas.length === 0)) notFound();

  const { resumen } = carpeta;
  const personas = carpeta.contratistas.flatMap((c) => c.personas);
  const conFaltantes = personas.filter((p) => p.faltantes.length > 0);
  const de = carpeta.contratistas.length === 1 ? carpeta.contratistas[0]!.contratista : null;
  const url = (cambio: { mes?: string; contratista?: string | null }) => {
    const datos = new URLSearchParams();
    datos.set("mes", cambio.mes ?? periodo);
    const contratista = cambio.contratista === undefined ? contratoMarcoId : cambio.contratista;
    if (contratista) datos.set("contratista", contratista);
    return `/fiscalizacion/${carpeta.obra.id}?${datos}`;
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 text-15 print:max-w-none print:px-0 print:py-0 print:text-13">
      <div className="mb-8 flex flex-wrap items-center gap-3 print:hidden">
        <Link href={`/expediente/${carpeta.obra.id}`} className={boton("fantasma")}>
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden />
          Volver al expediente
        </Link>
        <span className="grow" />
        <Link href={url({ mes: mesAnterior(`${periodo}-01`) })} className={boton("secundario", "chico")}>
          Mes anterior
        </Link>
        {esPeriodoCerrable(siguiente(periodo)) && (
          <Link href={url({ mes: siguiente(periodo) })} className={boton("secundario", "chico")}>
            Mes siguiente
          </Link>
        )}
        <Link href={`/fiscalizacion/${carpeta.obra.id}/codigo`} className={boton("secundario", "chico")}>
          Código para la DT
        </Link>
        <Imprimir />
      </div>

      {carpeta.contratistas.length > 1 || contratoMarcoId ? (
        <nav aria-label="Elegir contratista" className="mb-6 flex flex-wrap gap-2 print:hidden">
          <Link href={url({ contratista: null })} className={boton(contratoMarcoId ? "secundario" : "principal", "chico")}>
            Toda la obra
          </Link>
          {(contratoMarcoId ? [] : carpeta.contratistas).map((c) => (
            <Link key={c.contratoMarcoId} href={url({ contratista: c.contratoMarcoId })} className={boton("secundario", "chico")}>
              Solo {c.contratista}
            </Link>
          ))}
        </nav>
      ) : null}

      <header className="border-b-2 border-texto pb-4">
        <p className="text-13 text-texto-suave">Registro para fiscalización · Dirección del Trabajo o mutual</p>
        <h1 className="mt-1 text-28 font-semibold text-balance">
          {carpeta.obra.nombre}
          {de && `, ${de}`}
        </h1>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-13">
          <dt className="text-texto-suave">Período revisado</dt>
          <dd>{nombreDelMes(periodo)}</dd>
          <dt className="text-texto-suave">Generado</dt>
          <dd className="tabular-nums">
            {momento(carpeta.generadaEn)}, por {sesion.nombre}
          </dd>
          <dt className="text-texto-suave">Fuente</dt>
          <dd>Lo registrado en la plataforma a esa hora. Las firmas hechas en la plataforma son simuladas en esta demostración.</dd>
        </dl>
      </header>

      <section aria-labelledby="resumen" className="mt-6 break-inside-avoid">
        <h2 id="resumen" className="text-19 font-semibold">
          Resumen
        </h2>
        <p className="mt-1">
          {resumen.trabajadores === 0
            ? "No hay trabajadores registrados."
            : `${resumen.completos} de ${cuantos(resumen.trabajadores, "trabajador tiene", "trabajadores tienen")} su registro completo. ${
                conFaltantes.length > 0 ? `A ${cuantos(conFaltantes.length, "le falta algo", "les falta algo")}: el detalle va abajo.` : ""
              }`}
        </p>
        {resumen.contratistasConPapelesDelMesFaltantes.length > 0 && (
          <p className="mt-1 font-medium text-mal">
            Faltan papeles del cierre de {nombreDelMes(periodo)} de {resumen.contratistasConPapelesDelMesFaltantes.join(" y ")}.
          </p>
        )}
        {conFaltantes.length > 0 && (
          <table className="mt-3 w-full border-collapse text-left text-13">
            <thead>
              <tr className="border-b border-borde-fuerte">
                <th className="py-1.5 pr-3 font-medium">Trabajador</th>
                <th className="py-1.5 font-medium">Lo que falta o está pendiente</th>
              </tr>
            </thead>
            <tbody>
              {conFaltantes.map((p) => (
                <tr key={p.asignacionId} className="border-b border-borde align-top">
                  <td className="py-1.5 pr-3">
                    <a href={`#t-${p.asignacionId}`} className="font-medium print:no-underline">
                      {p.trabajador.nombre}
                    </a>
                  </td>
                  <td className="py-1.5">{p.faltantes.join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {carpeta.contratistas.map((contratista) => (
        <section key={contratista.contratoMarcoId} className="mt-10 print:break-before-page" aria-labelledby={`c-${contratista.contratoMarcoId}`}>
          <h2 id={`c-${contratista.contratoMarcoId}`} className="border-b border-texto pb-1 text-22 font-semibold">
            {contratista.contratista}
          </h2>
          <p className="mt-1 text-texto-suave">
            {contratista.faena ? `Faena: ${contratista.faena}. ` : "Faena sin leer todavía. "}
            {cuantos(contratista.personas.length, "trabajador", "trabajadores")}.
          </p>

          <Bloque titulo={`Cierre de ${nombreDelMes(periodo)}`}>
            <ul className="space-y-0.5">
              {contratista.papelesDelMes.map((p) => (
                <li key={p.documentoId}>
                  {p.nombre}: entregado el {dia(p.subidoEn)}
                  {!p.leido && " (todavía sin leer)"}
                </li>
              ))}
              {contratista.faltanDelMes.map((nombre) => (
                <li key={nombre} className="font-medium text-mal">
                  {nombre}: no entregado
                </li>
              ))}
            </ul>
          </Bloque>

          {contratista.retenciones.length > 0 && (
            <Bloque titulo="Retenciones">
              <ul className="space-y-2">
                {contratista.retenciones.map((r) => (
                  <li key={r.id}>
                    <span className="font-medium">
                      {r.tipo === "liberacion" ? "Liberación" : "Retención"}
                      {r.monto != null && ` de ${pesos(r.monto)}`}
                      {r.trabajador && `, por ${r.trabajador}`}
                    </span>
                    {" · "}
                    {r.estado === "pendiente"
                      ? `propuesta el ${dia(r.creadaEn)}, sin decidir`
                      : `${r.estado === "aprobada" ? "aprobada" : "rechazada"}${r.decididaPor ? ` por ${r.decididaPor}` : ""}${r.decididaEn ? ` el ${dia(r.decididaEn)}` : ""}`}
                    {r.liberadaEn && ` · liberada el ${dia(r.liberadaEn)}`}
                    <p className="text-texto-suave">{r.fundamento}</p>
                    {r.motivoDecision && <p className="text-texto-suave">Motivo de la decisión: {r.motivoDecision}</p>}
                  </li>
                ))}
              </ul>
            </Bloque>
          )}

          {contratista.avisos.length > 0 && (
            <Bloque titulo="Avisos al contratista">
              <Avisos avisos={contratista.avisos} />
            </Bloque>
          )}

          {contratista.personas.map((p) => (
            <Trabajador key={p.asignacionId} persona={p} periodo={periodo} />
          ))}
        </section>
      ))}

      <footer className="mt-12 border-t border-borde pt-3 text-13 text-texto-suave">
        Generado el {momento(carpeta.generadaEn)}. Incluye solo lo que la constructora puede ver por su derecho de información: no trae datos de
        previsión, salud ni banco del trabajador.
      </footer>
    </div>
  );
}

function siguiente(periodo: string) {
  const [año, mes] = periodo.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(año, mes, 1)).toISOString().slice(0, 7);
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mt-4 break-inside-avoid">
      <h3 className="text-13 font-semibold tracking-wide text-texto-suave uppercase">{titulo}</h3>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Avisos({ avisos }: { avisos: Persona["avisos"] }) {
  return (
    <ul className="space-y-0.5">
      {avisos.map((a) => (
        <li key={a.id}>
          <span className="tabular-nums">{momento(a.en)}</span> · {TIPO_DE_AVISO[a.tipo]} a {a.para}: {a.asunto}
          <span className="text-texto-suave"> · {a.leidoEn ? `leído el ${momento(a.leidoEn)}` : "sin leer"}</span>
        </li>
      ))}
    </ul>
  );
}

function Trabajador({ persona: p, periodo }: { persona: Persona; periodo: string }) {
  const completo = p.faltantes.length === 0;
  return (
    <article id={`t-${p.asignacionId}`} className="mt-8 border-t border-borde-fuerte pt-4 print:break-inside-avoid-page">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-19 font-semibold">{p.trabajador.nombre}</h3>
        <p className={cx("text-13 font-medium", completo ? "text-bien" : "text-mal")}>
          {completo ? "Registro completo" : cuantos(p.faltantes.length, "pendiente", "pendientes")}
        </p>
      </div>
      <p className="text-13 text-texto-suave tabular-nums">
        RUT {rutConPuntos(p.trabajador.rut)}
        {p.funcion && ` · ${p.funcion}`} · Veredicto: {p.veredicto ? NOMBRE_DE_VEREDICTO[p.veredicto] : "sin veredicto"} · Ingreso:{" "}
        {NOMBRE_DE_INGRESO[p.ingreso].toLowerCase()}
      </p>

      {!completo && (
        <ul className="mt-2 list-disc pl-5 text-mal">
          {p.faltantes.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      )}

      <Bloque titulo="Contrato y anexos">
        {p.contratos.length === 0 ? (
          <p className="font-medium text-mal">No hay contrato de trabajo cargado.</p>
        ) : (
          <ul className="space-y-1">
            {p.contratos.map((c) => (
              <li key={c.documentoId}>
                <span className="font-medium">{c.nombre}</span>
                {c.borrador && " (borrador)"}
                <span className="text-texto-suave">
                  {" · "}
                  {c.inicio ? `desde ${fechaDeDocumento(c.inicio)}` : "sin fecha de inicio leída"}
                  {c.termino ? ` hasta ${fechaDeDocumento(c.termino)}` : c.inicio ? ", sin fecha de término" : ""}
                </span>
                <br />
                <span className="text-13">
                  Firmas:{" "}
                  {c.firmasEnLaPlataforma.length > 0
                    ? c.firmasEnLaPlataforma
                        .map((f) => `${f.firmante} el ${momento(f.firmadaEn)}${f.simulada ? " (simulada)" : ""}`)
                        .join(", ")
                    : c.firmasLeidas.length > 0
                      ? c.firmasLeidas.map((f) => `${f.quien} ${f.presente ? "firmó" : "no firmó"}`).join(", ")
                      : "no se registran"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Bloque>

      <Bloque titulo="Documentos del legajo">
        <table className="w-full border-collapse text-left text-13">
          <tbody>
            {p.papeles.map((papel) => (
              <tr key={papel.nombre} className="border-b border-borde align-top last:border-b-0">
                <td className="py-1 pr-3">{papel.nombre}</td>
                <td className={cx("py-1 pr-3 whitespace-nowrap", papel.estado !== "al_dia" && "font-medium text-mal")}>
                  {ESTADO_DE_PAPEL[papel.estado]}
                </td>
                <td className="py-1 text-texto-suave">
                  {papel.vence && `Vence el ${fechaDeDocumento(papel.vence)}. `}
                  {papel.detalle}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Bloque>

      <Bloque titulo={`Asistencia de ${nombreDelMes(periodo)} contra lo pagado`}>
        <p>
          {cuantos(p.asistencia.diasEnAsistencia, "día", "días")} en el libro de asistencia, {cuantos(p.asistencia.diasEnFicha, "día", "días")} en la
          ficha del contratista.
          {p.mes ? (
            <>
              {" "}
              Cierre del mes: {cuantos(p.mes.diasTrabajados, "día trabajado", "días trabajados")},{" "}
              {p.mes.diasPagados == null ? "sin planilla de pago" : cuantos(p.mes.diasPagados, "pagado", "pagados")},{" "}
              {p.mes.diasCotizados == null ? "sin planilla de cotizaciones" : cuantos(p.mes.diasCotizados, "cotizado", "cotizados")}.
            </>
          ) : (
            " El mes no tiene cierre para esta persona."
          )}
        </p>
      </Bloque>

      <Bloque titulo="Avisos">
        {p.avisos.length === 0 ? <p className="text-texto-suave">No hay avisos sobre esta persona.</p> : <Avisos avisos={p.avisos} />}
      </Bloque>

      <Bloque titulo="Casos">
        {p.casos.length === 0 ? (
          <p className="text-texto-suave">No hay casos sobre esta persona.</p>
        ) : (
          <ul className="space-y-2">
            {p.casos.map((c) => (
              <li key={c.id}>
                <span className="font-medium">{c.titulo}</span>
                <span className="text-texto-suave">
                  {" · "}
                  {ESTADO_DE_CASO[c.estado] ?? c.estado} · abierto el {momento(c.abiertoEn)}
                  {c.cerradoEn && ` · cerrado el ${momento(c.cerradoEn)}`}
                </span>
                <ol className="mt-0.5 space-y-0.5 border-l border-borde pl-3 text-13">
                  {c.pasos.map((paso, i) => (
                    <li key={i}>
                      <span className="tabular-nums text-texto-suave">{momento(paso.en)}</span> ·{" "}
                      {paso.actor === "persona" ? "Respondió una persona: " : ""}
                      {paso.texto}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </Bloque>
    </article>
  );
}
