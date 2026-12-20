import { Download } from "lucide-react";
import { redirect } from "next/navigation";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { cuantos, momentoCorto, rutConPuntos } from "@/app/_ui/formato";
import { carpetaDelPase, CRITERIO, fichaDe, paseActual, registrar, type CarpetaDelPase } from "@/lib/fiscalizacion/acceso";
import type { EstadoDePapel } from "@/lib/expediente";
import { salirDeFiscalizar } from "../acciones";
import { Buscador } from "./Buscador";
import { Imprimir } from "../Imprimir";

const ESTADO: Record<EstadoDePapel, string> = {
  al_dia: "Cargado",
  falta: "No cargado",
  sin_firma: "Cargado, sin una firma",
  con_observacion: "Cargado, con una observación",
  en_revision: "Cargado, en revisión",
};

const TIPO: Record<string, string> = {
  contrato_marco: "Contrato entre la constructora y el contratista",
  contrato_trabajo: "Contrato de trabajo",
  anexo: "Anexo",
  papel_legajo: "Documento del trabajador",
  asistencia: "Asistencia",
  planilla_pago: "Planilla de pago (liquidaciones)",
  planilla_cotizaciones: "Planilla de cotizaciones",
  otro: "Certificado u otro (F30, F30-1)",
};

// Lo que se le pide al contratista y hoy puede no estar: se dice «No cargado», no se calla.
const DEL_CONTRATISTA = ["planilla_pago", "planilla_cotizaciones", "otro"] as const;

const soloDia = new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
const dia = (fecha: Date | null) => (fecha ? soloDia.format(fecha) : null);

type Documento = CarpetaDelPase["delContratista"][number];

const FIRMANTE: Record<string, string> = { trabajador: "el trabajador", empleador: "el empleador", contratista: "el contratista", mandante: "la constructora" };
const VEREDICTO: Record<string, string> = { apto: "apto", observado: "observado", no_apto: "no apto" };
const INGRESO: Record<string, string> = { pendiente: "sin decidir", propuesto: "propuesto, sin decidir", aprobado: "aprobado", rechazado: "rechazado" };

/** Quién revisó a la persona y quién decidió su ingreso, con fecha. */
function historialDe({ revision }: CarpetaDelPase["personas"][number]): string {
  const partes = [
    revision.veredicto && revision.veredictoEn
      ? `El agente revisó sus documentos el ${momentoCorto(revision.veredictoEn)}: ${VEREDICTO[revision.veredicto] ?? revision.veredicto}.`
      : "El agente todavía no revisa sus documentos.",
    revision.ingresoDecididoEn
      ? `Ingreso ${INGRESO[revision.ingreso] ?? revision.ingreso}${revision.ingresoDecididoPor ? ` por ${revision.ingresoDecididoPor}` : ""} el ${momentoCorto(revision.ingresoDecididoEn)}.`
      : `Ingreso ${INGRESO[revision.ingreso] ?? revision.ingreso}.`,
    "Ingreso excepcional autorizado: ninguno registrado.",
  ];
  return partes.join(" ");
}

function Enlaces({ documento }: { documento: Documento }) {
  if (!documento.descargable) return <span className="text-texto-suave">Sin archivo</span>;
  return (
    <span className="flex flex-wrap gap-x-3 print:hidden">
      <a href={`/fiscalizacion/dt/documento/${documento.id}`} target="_blank" className={enlace}>
        Ver
      </a>
      <a href={`/fiscalizacion/dt/documento/${documento.id}?descargar`} className={enlace}>
        Descargar
      </a>
      <a href={`/fiscalizacion/dt/documento/${documento.id}?pdf`} className={enlace}>
        En PDF
      </a>
    </span>
  );
}

function Lista({ documentos }: { documentos: Documento[] }) {
  return (
    <ul className="mt-1 border-y border-borde">
      {documentos.map((documento) => (
        <li key={documento.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-borde py-2 last:border-b-0">
          <span className="min-w-0">
            <span className="[overflow-wrap:anywhere]">{documento.nombre}</span>
            <span className="block text-13 text-texto-suave">
              {TIPO[documento.tipo] ?? documento.tipo}
              {documento.borrador ? ", borrador redactado por la plataforma" : ""}
              {documento.fecha ? `, del ${dia(documento.fecha)}` : ""}
            </span>
            <span className="block text-13 text-texto-tenue">
              Cargado el {momentoCorto(documento.subidoEn)}
              {documento.subidoPor ? ` por ${documento.subidoPor}` : ""}.
              {documento.leidoEn ? ` Leído por el agente el ${momentoCorto(documento.leidoEn)}.` : documento.borrador ? "" : " Todavía sin leer."}
              {documento.firmas.map((firma) => ` Firmó ${FIRMANTE[firma.firmante] ?? firma.firmante} el ${momentoCorto(firma.firmadaEn)}${firma.simulada ? " (firma simulada)" : ""}.`)}
            </span>
          </span>
          <Enlaces documento={documento} />
        </li>
      ))}
    </ul>
  );
}

/** Lo que ve el fiscalizador: solo lectura, sin límite de fecha, de un contratista en una obra. */
export default async function Fiscalizar() {
  const pase = await paseActual();
  if (!pase) redirect("/fiscalizacion");
  const carpeta = await carpetaDelPase(pase);
  await registrar(pase, "consulta_de_fiscalizacion", { trabajadores: carpeta.personas.length });
  const porId = new Map(carpeta.personas.flatMap((p) => p.documentos).map((d) => [d.id, d]));
  const ficha = fichaDe(carpeta);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 text-15 print:max-w-none print:px-0 print:py-0 print:text-13">
      <div className="mb-8 flex flex-wrap items-center gap-3 print:hidden">
        <form action={salirDeFiscalizar}>
          <button className={boton("fantasma")}>Salir</button>
        </form>
        <span className="grow" />
        <a href="/fiscalizacion/dt/carpeta?pdf" className={boton("secundario")}>
          <Download size={16} strokeWidth={1.75} aria-hidden />
          Carpeta completa en un PDF
        </a>
        <a href="/fiscalizacion/dt/carpeta" className={boton("secundario")}>
          <Download size={16} strokeWidth={1.75} aria-hidden />
          Carpeta completa en .zip
        </a>
        <Imprimir />
      </div>

      <header className="border-b-2 border-texto pb-4">
        <p className="text-13 text-texto-suave">Fiscalización · solo lectura · {CRITERIO}</p>
        <h1 className="mt-1 text-28 font-semibold text-balance">
          {carpeta.contratista.razonSocial}, {carpeta.obra}
        </h1>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-13">
          <dt className="text-texto-suave">RUT del contratista</dt>
          <dd className="tabular-nums">{rutConPuntos(carpeta.contratista.rut)}</dd>
          {carpeta.faena && (
            <>
              <dt className="text-texto-suave">Faena</dt>
              <dd>{carpeta.faena}</dd>
            </>
          )}
          <dt className="text-texto-suave">Trabajadores</dt>
          <dd>{carpeta.personas.length}</dd>
          <dt className="text-texto-suave">Consultado</dt>
          <dd className="tabular-nums">{momentoCorto(new Date())}</dd>
          <dt className="text-texto-suave">Fuente</dt>
          <dd>
            Lo cargado en la plataforma hasta ahora, sin límite de fecha. Lo que no existe dice «No cargado». Esta consulta y
            cada descarga quedan registradas, y el ingreso se avisó a la constructora y al contratista. Demostración con datos
            inventados.
          </dd>
        </dl>
      </header>

      <section aria-labelledby="ficha" className="mt-6 break-inside-avoid">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="ficha" className="text-19 font-semibold">
            Ficha del contratista
          </h2>
          <a href="/fiscalizacion/dt/ficha" className={cx(boton("secundario", "chico"), "print:hidden")}>
            <Download size={14} strokeWidth={1.75} aria-hidden />
            Ficha en PDF
          </a>
        </div>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {ficha.filas.map(({ rotulo, valor }) => (
            <div key={rotulo} className="contents">
              <dt className="text-texto-suave">{rotulo}</dt>
              <dd className={cx(valor === "No cargado" && "font-semibold")}>{valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="del-contratista" className="mt-8">
        <h2 id="del-contratista" className="text-19 font-semibold">
          Documentos del contratista
        </h2>
        <ul className="mt-2 grid gap-1 text-13">
          {DEL_CONTRATISTA.map((tipo) => {
            const cuantosHay = carpeta.delContratista.filter((d) => d.tipo === tipo).length;
            return (
              <li key={tipo}>
                {TIPO[tipo]}: {cuantosHay > 0 ? cuantos(cuantosHay, "documento cargado", "documentos cargados") : <b>No cargado</b>}
              </li>
            );
          })}
          <li>
            Pactos de horas extra: <b>No cargado</b>. La plataforma todavía no recibe este documento.
          </li>
        </ul>
        {carpeta.delContratista.length > 0 && <Lista documentos={carpeta.delContratista} />}
      </section>

      {carpeta.personas.length > 1 && <Buscador total={carpeta.personas.length} />}

      {carpeta.personas.length === 0 && <p className="mt-8 text-texto-suave">Este contratista no tiene trabajadores cargados en esta obra.</p>}

      {carpeta.personas.map((persona) => (
        <section
          key={persona.asignacionId}
          aria-labelledby={persona.asignacionId}
          data-trabajador={`${persona.trabajador.nombre} ${persona.trabajador.rut ?? ""}`}
          className="mt-8 break-inside-avoid"
        >
          <h2 id={persona.asignacionId} className="text-19 font-semibold">
            {persona.trabajador.nombre}
          </h2>
          <p className="text-13 text-texto-suave">
            <span className="tabular-nums">{rutConPuntos(persona.trabajador.rut)}</span>
            {persona.funcion ? `, ${persona.funcion}` : ""}.{" "}
            {persona.asistencia
              ? `Asistencia registrada: ${cuantos(persona.asistencia.dias, "día", "días")}, del ${dia(persona.asistencia.desde)} al ${dia(persona.asistencia.hasta)}.`
              : "Asistencia: no cargada."}
          </p>
          <p className="mt-0.5 text-13 text-texto-suave">{historialDe(persona)}</p>
          <table className="mt-2 w-full border-collapse text-left text-13">
            <thead>
              <tr className="border-b border-borde-fuerte text-texto-suave">
                <th className="py-1.5 pr-3 font-medium">Documento que se le pide</th>
                <th className="py-1.5 pr-3 font-medium">Estado</th>
                <th className="py-1.5 font-medium print:hidden">Archivo</th>
              </tr>
            </thead>
            <tbody>
              {carpeta.columnas.map(({ clave, nombre }) => {
                const celda = persona.celdas[clave];
                const documento = celda?.documentoId ? porId.get(celda.documentoId) : undefined;
                return (
                  <tr key={clave} className="border-b border-borde align-top">
                    <td className="py-1.5 pr-3">{nombre}</td>
                    <td className={cx("py-1.5 pr-3", celda?.estado === "falta" && "font-semibold")}>
                      {ESTADO[celda?.estado ?? "falta"]}
                      {celda?.detalle && celda.estado !== "falta" ? <span className="block text-texto-suave">{celda.detalle}</span> : null}
                    </td>
                    <td className="py-1.5 print:hidden">{documento ? <Enlaces documento={documento} /> : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {persona.documentos.length > 0 && (
            <>
              <h3 className="mt-3 text-13 font-semibold">Todo lo cargado de esta persona ({persona.documentos.length})</h3>
              <Lista documentos={persona.documentos} />
            </>
          )}
        </section>
      ))}

      <p className="mt-8 max-w-[72ch] text-13 text-texto-suave">
        Se muestra lo que la constructora puede ver de este contratista en esta obra. No incluye datos de salud, previsión
        ni banco de los trabajadores. La plataforma no registra ingresos excepcionales. {CRITERIO}
      </p>
    </div>
  );
}
