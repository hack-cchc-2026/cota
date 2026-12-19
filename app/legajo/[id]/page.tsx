import Link from "next/link";
import { notFound } from "next/navigation";
import {
  estaEnRevision,
  fechaCorta,
  momentoCorto,
  NOMBRE_DE_INGRESO,
  NOMBRE_DE_VEREDICTO,
  nombreDeCampo,
  nombreDeRegla,
  rutConPuntos,
  valorLegible,
} from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Veredicto } from "@/app/_ui/Veredicto";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario, inicioDe } from "@/lib/sesion";
import { Estado } from "@/lib/tipos";
import { corregirVeredicto, decidirIngreso } from "./acciones";
import { cargarLegajo, fichaDe } from "./datos";
import { FALLAS, type Falla } from "./fallas";
import { Visor } from "./Visor";

const ARREGLO = {
  anexo: "Anexo",
  contrato_corregido: "Contrato corregido",
  carta: "Carta",
  pedir_documento: "Documento que falta",
  pedir_firma: "Firma que falta",
} as Record<string, string>;

const boton = "rounded-md px-3 py-1.5 text-sm font-medium";
const tarjeta = "rounded-lg border border-stone-200 bg-white p-4";

export default async function LegajoDelTrabajador({ params, searchParams }: PageProps<"/legajo/[id]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { quien } = sesion;
  const [{ id }, consulta] = await Promise.all([params, searchParams]);
  const legajo = await cargarLegajo(alcance(quien), id);
  if (!legajo) notFound();
  const { asignacion, documentos, hallazgos, citas } = legajo;
  const { trabajador, contratoMarco } = asignacion;

  // Lo elegido viaja en la dirección: una cita marca su texto en el documento de al lado.
  const cita = citas.find(({ clave }) => clave === consulta.cita) ?? null;
  const elegido =
    documentos.find((documento) => documento.id === (cita?.documentoId ?? consulta.doc)) ??
    documentos.find((documento) => documento.tipo === "contrato_trabajo") ??
    documentos[0];
  const ficha = elegido ? fichaDe(elegido) : null;
  const falla = typeof consulta.falla === "string" && consulta.falla in FALLAS ? FALLAS[consulta.falla as Falla] : null;

  const enRevision = estaEnRevision(asignacion);
  // El veredicto vigente es de una persona si coincide con la última corrección.
  const ultima = asignacion.correcciones[0];
  const corregidoPor =
    ultima?.estadoNuevo === asignacion.veredicto && ultima.motivo === asignacion.veredictoRazon
      ? ultima.usuario.nombre
      : null;
  const propuesta = asignacion.propuestas[0];
  const porDecidir = asignacion.ingreso === "pendiente" && asignacion.veredicto === "apto" && !enRevision;
  const verCita = (clave: string) => `/legajo/${asignacion.id}?cita=${encodeURIComponent(clave)}`;

  return (
    <Marco sesion={sesion}>
      <Link href={inicioDe(sesion)} className="text-sm text-stone-600 hover:underline">
        ← Volver
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{trabajador.nombre}</h1>
          <p className="mt-1 text-stone-600">
            {rutConPuntos(trabajador.rut)} · {asignacion.funcion ?? "función sin leer"} ·{" "}
            {contratoMarco.contratista.razonSocial} · {contratoMarco.obra.nombre}
          </p>
        </div>
        <div className="text-right">
          <Veredicto estado={asignacion.veredicto} enRevision={enRevision} />
          {(asignacion.veredicto === "apto" || asignacion.ingreso !== "pendiente") && (
            <p className="mt-1 text-xs text-stone-500">
              Ingreso: {NOMBRE_DE_INGRESO[asignacion.ingreso].toLowerCase()}
              {asignacion.ingresoDecididoEn && ` el ${momentoCorto(asignacion.ingresoDecididoEn)}`}
            </p>
          )}
        </div>
      </div>
      {falla && <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">{falla}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="lg:sticky lg:top-4 lg:self-start">
          {elegido ? (
            <Visor documento={elegido} cita={cita} />
          ) : (
            <p className={`${tarjeta} text-sm text-stone-600`}>Este trabajador todavía no tiene documentos cargados.</p>
          )}
        </div>

        <div className="space-y-4">
          <section className={tarjeta}>
            <h2 className="text-sm font-semibold">
              {corregidoPor ? `Veredicto corregido por ${corregidoPor}` : "Veredicto del agente"}
            </h2>
            {enRevision ? (
              <p className="mt-2 text-sm text-stone-700">
                Hay documentos nuevos que el agente todavía no revisa. El veredicto aparece aquí cuando termine.
              </p>
            ) : asignacion.veredicto ? (
              <p className="mt-2 text-sm text-stone-700">{asignacion.veredictoRazon}</p>
            ) : (
              <p className="mt-2 text-sm text-stone-700">Todavía no hay documentos que revisar.</p>
            )}

            {asignacion.ingreso !== "pendiente" && (
              <p className="mt-3 border-t border-stone-100 pt-3 text-sm text-stone-700">
                <span className="font-medium">
                  Ingreso {asignacion.ingreso}
                  {propuesta?.decididaPor && ` por ${propuesta.decididaPor.nombre}`}.
                </span>
                {propuesta?.motivoDecision && ` «${propuesta.motivoDecision}»`}
              </p>
            )}
            {porDecidir && propuesta?.estado === "pendiente" && (
              <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                <span className="font-medium">El agente propone el ingreso.</span> {propuesta.fundamento}
              </p>
            )}
            {porDecidir && puede(quien, "aprobar_ingreso") && (
              <div className="mt-3 space-y-2 border-t border-stone-100 pt-3">
                <form action={decidirIngreso.bind(null, asignacion.id, "aprobado")}>
                  <button className={`${boton} bg-emerald-700 text-white hover:bg-emerald-800`}>Aprobar ingreso</button>
                </form>
                <details>
                  <summary className="cursor-pointer text-sm text-stone-600">Rechazar el ingreso</summary>
                  <form action={decidirIngreso.bind(null, asignacion.id, "rechazado")} className="mt-2 space-y-2">
                    <textarea
                      name="motivo"
                      required
                      rows={2}
                      placeholder="Por qué no entra"
                      className="block w-full rounded-md border border-stone-300 px-3 py-2 text-sm"
                    />
                    <button className={`${boton} border border-stone-300 hover:bg-stone-100`}>Rechazar ingreso</button>
                  </form>
                </details>
              </div>
            )}
            {porDecidir && !puede(quien, "aprobar_ingreso") && (
              <p className="mt-3 text-sm text-stone-600">El ingreso lo aprueba el administrativo de obra.</p>
            )}
            {quien.rol === "contratista" && (
              <Link
                href={`/contratista/cargar?asignacion=${asignacion.id}`}
                className={`${boton} mt-3 inline-block border border-stone-300 hover:bg-stone-100`}
              >
                Agregar documentos
              </Link>
            )}
          </section>

          {!enRevision && hallazgos.length > 0 && (
            <section className={tarjeta}>
              <h2 className="text-sm font-semibold">Lo que encontró</h2>
              <ul className="mt-2 space-y-4">
                {hallazgos.map((hallazgo) => (
                  <li key={hallazgo.id} className="text-sm">
                    <p className="flex flex-wrap items-center gap-2">
                      <Veredicto estado={hallazgo.gravedad} />
                      <span className="font-medium">{nombreDeRegla(hallazgo.regla)}</span>
                      <span className="text-xs text-stone-500">
                        {hallazgo.origen === "codigo" ? "regla fija" : "juicio del modelo"}
                      </span>
                    </p>
                    <p className="mt-1 text-stone-700">{hallazgo.descripcion}</p>
                    <ul className="mt-2 space-y-1">
                      {hallazgo.evidencias.map((evidencia, indice) =>
                        evidencia.clase === "cita" ? (
                          <li key={indice}>
                            <Link
                              href={verCita(evidencia.clave)}
                              scroll={false}
                              className={`block rounded border-l-2 px-2 py-1 text-stone-700 hover:bg-amber-50 ${
                                cita?.clave === evidencia.clave ? "border-amber-500 bg-amber-50" : "border-stone-300"
                              }`}
                            >
                              «{evidencia.texto}» <span className="text-xs text-stone-500">pág. {evidencia.pagina}</span>
                            </Link>
                          </li>
                        ) : (
                          <li key={indice} className="rounded border-l-2 border-stone-300 px-2 py-1 text-stone-700">
                            Falta: {evidencia.falta}
                          </li>
                        ),
                      )}
                    </ul>
                    {hallazgo.arregloResumen && (
                      <p className="mt-2 text-stone-700">
                        <span className="font-medium">
                          Arreglo{hallazgo.arregloTipo && ARREGLO[hallazgo.arregloTipo] ? ` · ${ARREGLO[hallazgo.arregloTipo]}` : ""}:
                        </span>{" "}
                        {hallazgo.arregloResumen}
                        {documentos.some((documento) => documento.id === hallazgo.arregloDocumentoId) && (
                          <>
                            {" "}
                            <Link
                              href={`/legajo/${asignacion.id}?doc=${hallazgo.arregloDocumentoId}`}
                              scroll={false}
                              className="text-sky-700 underline"
                            >
                              Ver el borrador
                            </Link>
                          </>
                        )}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={tarjeta}>
            <h2 className="text-sm font-semibold">Documentos</h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {documentos.map((documento) => (
                <li key={documento.id}>
                  <Link
                    href={`/legajo/${asignacion.id}?doc=${documento.id}`}
                    scroll={false}
                    className={`block rounded-full px-3 py-1 text-xs ring-1 ${
                      documento.id === elegido?.id
                        ? "bg-stone-900 text-white ring-stone-900"
                        : "text-stone-700 ring-stone-300 hover:bg-stone-100"
                    }`}
                  >
                    {documento.nombre}
                    {documento.origen === "redactado" && " (borrador)"}
                  </Link>
                </li>
              ))}
            </ul>

            {elegido && (
              <>
                <h3 className="mt-4 text-xs font-semibold text-stone-500">Lo que leyó el agente en este documento</h3>
                {ficha ? (
                  <>
                    <div className="mt-1 divide-y divide-stone-100">
                      {ficha.datos.map((dato, indice) => {
                        const clave = `d.${elegido.id}.${indice}`;
                        return (
                          <Link
                            key={clave}
                            href={verCita(clave)}
                            scroll={false}
                            className={`grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 px-1 py-1.5 text-sm hover:bg-amber-50 ${
                              cita?.clave === clave ? "bg-amber-50" : ""
                            }`}
                          >
                            <span className="text-stone-500">{nombreDeCampo(dato.campo)}</span>
                            <span className="text-stone-800">{valorLegible(dato.campo, dato.valor)}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-sm text-stone-700">
                      Firmas:{" "}
                      {ficha.firmas.length === 0
                        ? "no se encontró ningún espacio para firmar"
                        : ficha.firmas
                            .map((firma) => `${firma.quien} ${firma.presente ? "firmó" : "no firmó"}`)
                            .join(" · ")}
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-stone-600">
                    {elegido.origen === "redactado"
                      ? "Es un borrador redactado por el agente. Falta firmarlo."
                      : "El agente todavía no lo ha leído."}
                  </p>
                )}
              </>
            )}
          </section>

          {puede(quien, "corregir_veredicto") && asignacion.veredicto && !enRevision && (
            <section className={tarjeta}>
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Corregir el veredicto</summary>
                <form action={corregirVeredicto.bind(null, asignacion.id)} className="mt-3 space-y-3">
                  <p className="text-sm text-stone-600">
                    Lo que escribas queda como criterio de esta obra: el agente lo tiene en cuenta en sus próximas
                    revisiones.
                  </p>
                  <label className="block text-sm font-medium">
                    Veredicto correcto
                    <select name="estado" className="mt-1 block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm">
                      {Estado.options
                        .filter((estado) => estado !== asignacion.veredicto)
                        .map((estado) => (
                          <option key={estado} value={estado}>
                            {NOMBRE_DE_VEREDICTO[estado]}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium">
                    Por qué
                    <textarea
                      name="motivo"
                      required
                      rows={3}
                      className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <button className={`${boton} bg-stone-900 text-white hover:bg-stone-700`}>Cambiar veredicto</button>
                </form>
              </details>
            </section>
          )}

          {asignacion.correcciones.length > 0 && (
            <section className={tarjeta}>
              <h2 className="text-sm font-semibold">Correcciones</h2>
              <ul className="mt-2 space-y-3">
                {asignacion.correcciones.map((correccion) => (
                  <li key={correccion.id} className="text-sm">
                    <p className="text-stone-700">
                      {correccion.usuario.nombre} lo cambió
                      {correccion.estadoAnterior && ` de ${NOMBRE_DE_VEREDICTO[correccion.estadoAnterior].toLowerCase()}`} a{" "}
                      {NOMBRE_DE_VEREDICTO[correccion.estadoNuevo].toLowerCase()} el {momentoCorto(correccion.creadaEn)}.
                    </p>
                    <p className="mt-1 text-stone-600">«{correccion.motivo}»</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-xs text-stone-500">
            Contrato marco: {contratoMarco.faena ?? "faena sin leer"}, del {fechaCorta(contratoMarco.fechaInicio)} al{" "}
            {fechaCorta(contratoMarco.fechaTermino)}.
          </p>
        </div>
      </div>
    </Marco>
  );
}
