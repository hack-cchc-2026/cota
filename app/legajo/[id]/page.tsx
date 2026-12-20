import { ChevronDown } from "lucide-react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONSECUENCIA, consecuenciaDe, REVISION_DETENIDA, type Consecuencia } from "@/app/_ui/consecuencia";
import { Dialogo } from "@/app/_ui/Dialogo";
import { cargarActividad } from "@/app/_ui/Actividad";
import { areaDeTexto, boton, campo, cx, enlace, rotulo } from "@/app/_ui/estilos";
import {
  conMayuscula,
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
import { Copiar } from "@/app/_ui/Copiar";
import { Aviso, Encabezado, Vacio } from "@/app/_ui/Pagina";
import { Estado as Punto, Veredicto } from "@/app/_ui/Veredicto";
import { mensajeDeFalla } from "@/lib/casos/fallas";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { Estado } from "@/lib/tipos";
import { corregirVeredicto, decidirIngreso, reintentarRevision, renovarEnlace, retirarIngreso } from "./acciones";
import { cargarLegajo, fichaDe } from "./datos";
import { Desvincular } from "./Desvincular";
import { FALLAS, type Falla } from "./fallas";
import { ParaCorregir, pideAnexo } from "./ParaCorregir";
import { Subir } from "./Subir";
import { Visor } from "./Visor";
import { ultimaRevision } from "@/lib/eventos";
import { estaEnRevision } from "@/lib/revision";

// Una ausencia que la descripción del hallazgo ya nombra no se repite debajo.
const yaDicho = (descripcion: string, falta: string) => descripcion.toLowerCase().includes(falta.toLowerCase());

const INICIO = { administrador_obra: "Trabajadores", administrativo_obra: "Trabajadores", contratista: "Mi gente", portero: "Trabajadores" } as const;

// Las pestañas del visor: primero lo del trabajador, al final el contrato marco con que se cruza.
const ORDEN_DE_PESTANA: Record<string, number> = { contrato_trabajo: 0, anexo: 1, papel_legajo: 2, contrato_marco: 5 };
const lugarDe = ({ tipo, origen }: { tipo: string; origen: string }) =>
  origen === "redactado" ? 4 : (ORDEN_DE_PESTANA[tipo] ?? 3);

const titulo = "text-16 font-medium";
const TARJETA = "overflow-hidden rounded-bloque border border-borde bg-superficie px-5 py-4";
// El borde de la tarjeta de estado: lo que detiene el ingreso, o que ya puede entrar.
const MARCA: Partial<Record<Consecuencia, string>> = { no_entra: "before:bg-mal", falta: "before:bg-ojo", en_obra: "before:bg-bien" };
// Una cita o un dato leído: al elegirlo queda marcado aquí y en el documento.
const elegible = (elegida: boolean) =>
  cx(
    "block rounded-fila transition-colors duration-150 focus-visible:-outline-offset-2",
    elegida ? "bg-primario-suave" : "hover:bg-realce",
  );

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
  const falla =
    typeof consulta.falla === "string" && consulta.falla in FALLAS ? FALLAS[consulta.falla as Falla] : mensajeDeFalla(consulta.falla);

  const enRevision = estaEnRevision(asignacion);
  // Lo que pasó con este legajo según la bitácora. El contratista no ve la bitácora de la obra.
  const historia = await cargarActividad(alcance(quien), 200, asignacion.id);
  const revision = enRevision ? await ultimaRevision(contratoMarco.obraId, asignacion.id) : null;
  // El veredicto vigente es de una persona si coincide con la última corrección.
  const ultima = asignacion.correcciones[0];
  const corregidoPor =
    ultima?.estadoNuevo === asignacion.veredicto && ultima.motivo === asignacion.veredictoRazon
      ? ultima.usuario.nombre
      : null;
  const propuesta = asignacion.propuestas[0];
  const porDecidir = asignacion.ingreso === "pendiente" && asignacion.veredicto === "apto" && !enRevision;
  const puedeDecidir = porDecidir && puede(quien, "aprobar_ingreso");
  const puedeCorregir = puede(quien, "corregir_veredicto") && asignacion.veredicto && !enRevision;
  const verCita = (clave: string) => `/legajo/${asignacion.id}?cita=${encodeURIComponent(clave)}`;
  // Cuando una acción resulta, el legajo cambia y sus diálogos vuelven cerrados.
  const version = `${asignacion.veredicto}-${asignacion.ingreso}-${asignacion.correcciones.length}`;
  // Arriba va lo que su estado significa para entrar a la obra; el veredicto es la razón.
  const estado = consecuenciaDe({ ...asignacion, enRevision, documentos: asignacion.documentos.filter(({ origen, tipo }) => origen === "subido" || tipo === "contrato_trabajo") });
  // Si la última revisión falló, los documentos nuevos no los está leyendo nadie.
  const detenida = enRevision && Boolean(revision?.noTermino);
  const consecuencia = detenida ? REVISION_DETENIDA : CONSECUENCIA[estado];
  const sinRevisar = asignacion.documentos
    .filter(({ origen, creadoEn }) => origen !== "redactado" && (!asignacion.veredictoEn || creadoEn > asignacion.veredictoEn))
    .reduce<Date | null>((ultimo, { creadoEn }) => (!ultimo || creadoEn > ultimo ? creadoEn : ultimo), null);
  const esContratista = quien.rol === "contratista";
  // Un documento citado por un problema lleva una marca en su ficha del visor.
  const observados = new Set(
    hallazgos.flatMap(({ evidencias }) => evidencias.filter((evidencia) => evidencia.clase === "cita").map(({ documentoId }) => documentoId)),
  );
  const bloqueado = asignacion.veredicto === "no_apto" || asignacion.veredicto === "observado";
  const leyendoDato = cita?.clave.startsWith("d.") ?? false;

  const historiaDelLegajo = historia.length > 0 && (
    <details className={cx(TARJETA, "group py-2")}>
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <span className={titulo}>
          Historia de este legajo <span className="text-13 font-normal text-texto-tenue tabular-nums">{historia.length}</span>
        </span>
        <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <ol className="pb-2">
        {historia.map((hecho) => (
          <li key={hecho.clave} className="border-b border-borde py-2.5 text-15 last:border-b-0">
            <span className="text-13 text-texto-tenue">
              {momentoCorto(hecho.cuando)}, {hecho.autor}
            </span>
            <span className="block">{hecho.resumen}</span>
          </li>
        ))}
      </ol>
    </details>
  );

  // Va al final de la columna: lo primero que se lee es qué hay que corregir.
  const enlacePersonal = (
        <details className={cx(TARJETA, "group py-2")}>
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
            <span className={titulo}>Enlace personal de {trabajador.nombre}</span>
            <ChevronDown size={18} strokeWidth={1.75} aria-hidden className="shrink-0 text-texto-tenue transition-transform duration-150 group-open:rotate-180" />
          </summary>
          <p className="max-w-[72ch] text-15 text-texto-suave">
            Con este enlace entra a su carpeta sin crear una cuenta: firma, ve sus documentos y confirma sus días. En
            esta demostración no se manda por mensaje: cópialo y pásaselo. Si se perdió o lo tiene otra persona, crea
            uno nuevo y el anterior deja de servir.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 pb-2">
            <span className="min-w-0 text-13 break-all text-texto-suave">/t/{trabajador.enlace}</span>
            <Copiar ruta={`/t/${trabajador.enlace}`} />
            <form action={renovarEnlace.bind(null, asignacion.id)}>
              <button className={boton("fantasma", "chico")}>Crear un enlace nuevo</button>
            </form>
          </div>
        </details>
  );

  return (
    <Marco sesion={sesion} lienzo>
      <Encabezado
        volver={{ href: "/trabajadores", nombre: INICIO[quien.rol] }}
        titulo={trabajador.nombre}
        estado={`${contratoMarco.contratista.razonSocial} en ${contratoMarco.obra.nombre}. ${asignacion.funcion ? conMayuscula(asignacion.funcion) : "Función sin leer"}. RUT ${rutConPuntos(trabajador.rut)}.`}
      >
        {puedeDecidir && (
          <>
            <Dialogo
              key={version}
              abrir="Rechazar ingreso"
              titulo={`Rechazar el ingreso de ${trabajador.nombre}`}
              descripcion="El motivo queda en la bitácora y lo ve el contratista."
            >
              <form action={decidirIngreso.bind(null, asignacion.id, "rechazado")} className="space-y-5">
                {falla && <Aviso tono="mal">{falla}</Aviso>}
                <label className={rotulo}>
                  Por qué no entra
                  <textarea name="motivo" required rows={3} className={areaDeTexto} />
                </label>
                <BotonDeEnvio className={boton("peligro")}>Rechazar ingreso</BotonDeEnvio>
              </form>
            </Dialogo>
            <form action={decidirIngreso.bind(null, asignacion.id, "aprobado")}>
              <BotonDeEnvio className={boton("principal")}>Aprobar ingreso</BotonDeEnvio>
            </form>
          </>
        )}
        {asignacion.ingreso === "rechazado" && asignacion.veredicto === "apto" && !enRevision && puede(quien, "aprobar_ingreso") && (
          <form action={decidirIngreso.bind(null, asignacion.id, "aprobado")}>
            <button className={boton("secundario")}>Aprobar ingreso</button>
          </form>
        )}
        {esContratista && <Desvincular asignacionId={asignacion.id} trabajador={trabajador.nombre} falla={falla} />}
        {esContratista && <Subir asignacionId={asignacion.id} trabajador={trabajador.nombre} documentos={documentos} pideAnexo={pideAnexo(hallazgos)} />}
        {asignacion.ingreso === "aprobado" && puede(quien, "aprobar_ingreso") && (
          <Dialogo
            key={version}
            abrir="Retirar el ingreso"
            titulo={`Retirar el ingreso de ${trabajador.nombre}`}
            descripcion="Deja de estar habilitado para entrar a la obra. El motivo queda en la bitácora y le llega al contratista."
          >
            <form action={retirarIngreso.bind(null, asignacion.id)} className="space-y-5">
              {falla && <Aviso tono="mal">{falla}</Aviso>}
              <label className={rotulo}>
                Por qué ya no entra
                <textarea name="motivo" required rows={3} className={areaDeTexto} />
              </label>
              <BotonDeEnvio className={boton("peligro")}>Retirar el ingreso</BotonDeEnvio>
            </form>
          </Dialogo>
        )}
      </Encabezado>

      {falla && (
        <Aviso tono="mal" className="mt-7">
          {falla}
        </Aviso>
      )}
      {revision?.noTermino && (
        <Aviso tono="mal" className="mt-6">
          <p>
            El agente no pudo terminar de revisar los documentos que se subieron
            {sinRevisar ? ` el ${momentoCorto(sinRevisar)}` : ""}. Quedaron guardados: no hace falta subirlos otra vez.
          </p>
          <form action={reintentarRevision.bind(null, asignacion.id)} className="mt-3">
            <button className={boton("secundario")}>Pedirle que revise de nuevo</button>
          </form>
        </Aviso>
      )}

      <div
        className="mt-6 grid gap-4 @2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @6xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]"
      >
        <div className={cx("min-w-0 @2xl:sticky @2xl:top-6 @2xl:self-start", esContratista && "@max-2xl:order-2")}>
          {elegido ? (
            <Visor
              documento={elegido}
              cita={cita}
              observadas={
                // El contrato marco es contra lo que se compara: ahí no hay nada que corregir.
                !enRevision && elegido.tipo !== "contrato_marco"
                  ? hallazgos.flatMap(({ regla, gravedad, evidencias }) =>
                      evidencias.flatMap((evidencia) =>
                        evidencia.clase === "cita" && evidencia.documentoId === elegido.id
                          ? [{ ...evidencia, tono: gravedad === "no_apto" ? ("mal" as const) : ("ojo" as const), regla: nombreDeRegla(regla) }]
                          : [],
                      ),
                    )
                  : []
              }
              pestanas={documentos
                .toSorted((a, b) => lugarDe(a) - lugarDe(b))
                .map((documento) => ({
                  clave: documento.id,
                  href: `/legajo/${asignacion.id}?doc=${documento.id}`,
                  nombre: documento.tipo === "contrato_marco" ? "Contrato marco" : documento.nombre,
                  nota: documento.origen === "redactado" ? "Borrador" : undefined,
                  alerta: observados.has(documento.id),
                }))}
            />
          ) : (
            <Vacio
              accion={
                esContratista && <Subir asignacionId={asignacion.id} trabajador={trabajador.nombre} documentos={documentos} pideAnexo={pideAnexo(hallazgos)} />
              }
            >
              Aquí se ve cada documento del legajo, con lo que el agente leyó en él. Este trabajador todavía no tiene
              documentos cargados.
            </Vacio>
          )}
        </div>

        {esContratista ? (
          <div className="grid min-w-0 content-start gap-4">
            <ParaCorregir legajo={legajo} consecuencia={estado} enRevision={enRevision} detenida={detenida} cita={cita} elegido={elegido} />
            {historiaDelLegajo}
            {enlacePersonal}
          </div>
        ) : (
        <div className="grid min-w-0 content-start gap-4">
          <section
            className={cx(
              TARJETA,
              "relative before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
              puedeDecidir ? "before:bg-primario" : detenida ? "before:bg-mal" : MARCA[estado],
            )}
          >
            <h2 className="text-22 font-medium">
              <Punto punto={consecuencia.punto} className="gap-2.5 whitespace-normal">
                {consecuencia.nombre}
              </Punto>
            </h2>
            <p className="mt-1 text-texto-suave">{consecuencia.sigue(quien.rol, false)}</p>

            {asignacion.veredicto && !enRevision && (
              <div className="mt-4 border-t border-borde pt-4">
                <p className="flex flex-wrap items-baseline gap-x-2 text-13 text-texto-suave">
                  {corregidoPor ? `Veredicto corregido por ${corregidoPor}:` : "Veredicto del agente:"}
                  <Veredicto estado={asignacion.veredicto} className="text-15" />
                </p>
                <p className="mt-1.5">{asignacion.veredictoRazon}</p>
              </div>
            )}

            {porDecidir && propuesta?.estado === "pendiente" && (
              <Aviso className="mt-4">
                <p className="font-medium">El agente propone el ingreso.</p>
                <p className="mt-0.5 text-texto-suave">{propuesta.fundamento}</p>
                {!puedeDecidir && <p className="mt-0.5 text-texto-suave">Lo aprueba el administrativo de obra.</p>}
              </Aviso>
            )}
            {porDecidir && propuesta?.estado !== "pendiente" && !puedeDecidir && (
              <p className="mt-2 text-texto-suave">El ingreso lo aprueba el administrativo de obra.</p>
            )}
            {asignacion.ingreso !== "pendiente" && (
              <p className="mt-3 text-texto-suave">
                Ingreso {NOMBRE_DE_INGRESO[asignacion.ingreso].toLowerCase()}
                {propuesta?.decididaPor && ` por ${propuesta.decididaPor.nombre}`}
                {asignacion.ingresoDecididoEn && ` el ${momentoCorto(asignacion.ingresoDecididoEn)}`}.
                {propuesta?.motivoDecision && ` «${propuesta.motivoDecision}»`}
              </p>
            )}

            {puedeCorregir && asignacion.veredicto && (
              <div className="mt-4">
                <Dialogo
                  key={version}
                  abrir="Corregir el veredicto"
                  tamano="chico"
                  titulo="Corregir el veredicto"
                  descripcion="Lo que escribas queda como criterio de esta obra: el agente lo tiene en cuenta en sus próximas revisiones."
                >
                  <form action={corregirVeredicto.bind(null, asignacion.id)} className="space-y-5">
                    {falla && <Aviso tono="mal">{falla}</Aviso>}
                    <label className={rotulo}>
                      Veredicto correcto
                      <select name="estado" className={campo}>
                        {Estado.options
                          .filter((estado) => estado !== asignacion.veredicto)
                          .map((estado) => (
                            <option key={estado} value={estado}>
                              {NOMBRE_DE_VEREDICTO[estado]}
                            </option>
                          ))}
                      </select>
                    </label>
                    <label className={rotulo}>
                      Por qué
                      <textarea name="motivo" required rows={4} className={areaDeTexto} />
                    </label>
                    <BotonDeEnvio className={boton("principal")}>Cambiar veredicto</BotonDeEnvio>
                  </form>
                </Dialogo>
              </div>
            )}
          </section>

          {!enRevision && hallazgos.length > 0 && (
            <section className={TARJETA}>
              <h2 className={titulo}>{bloqueado ? "Qué falta" : "Lo que encontró el agente"}</h2>
              <ul className="mt-3 space-y-5">
                {hallazgos.map((hallazgo) => (
                  <li key={hallazgo.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <p className="font-medium">{nombreDeRegla(hallazgo.regla)}</p>
                      <p className="text-13 text-texto-tenue">
                        {hallazgo.origen === "codigo" ? "Regla fija" : "Juicio del agente"}
                        {hallazgo.gravedad !== asignacion.veredicto && `, ${NOMBRE_DE_VEREDICTO[hallazgo.gravedad].toLowerCase()}`}
                      </p>
                    </div>
                    <p className="mt-0.5">{hallazgo.descripcion}</p>
                    {hallazgo.evidencias.some((evidencia) => evidencia.clase === "cita" || !yaDicho(hallazgo.descripcion, evidencia.falta)) && (
                      <ul className="mt-1.5 space-y-1">
                        {hallazgo.evidencias.map((evidencia, indice) =>
                          evidencia.clase === "cita" ? (
                            <li key={indice}>
                              <Link
                                href={verCita(evidencia.clave)}
                                scroll={false}
                                aria-current={cita?.clave === evidencia.clave ? "true" : undefined}
                                className={cx(elegible(cita?.clave === evidencia.clave), "-mx-3 px-3 py-2")}
                              >
                                <span className="font-papel">«{evidencia.texto}»</span>
                                <span className="ml-2 text-13 whitespace-nowrap text-texto-tenue">
                                  página {evidencia.pagina}
                                </span>
                              </Link>
                            </li>
                          ) : (
                            !yaDicho(hallazgo.descripcion, evidencia.falta) && (
                              <li key={indice} className="text-texto-suave">
                                Falta: {evidencia.falta}
                              </li>
                            )
                          ),
                        )}
                      </ul>
                    )}
                    {hallazgo.arregloResumen && (
                      <p className="mt-1.5 text-texto-suave">
                        <span className="font-medium text-texto">El arreglo:</span> {hallazgo.arregloResumen}{" "}
                        {documentos.some((documento) => documento.id === hallazgo.arregloDocumentoId) && (
                          <Link href={`/legajo/${asignacion.id}?doc=${hallazgo.arregloDocumentoId}`} scroll={false} className={enlace}>
                            Ver el borrador
                          </Link>
                        )}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {elegido && (
            <details open={leyendoDato} className={cx(TARJETA, "group py-2")}>
              <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
                <h2 className={titulo}>Lo que leyó el agente en este documento</h2>
                <ChevronDown
                  size={18}
                  strokeWidth={1.75}
                  aria-hidden
                  className="shrink-0 text-texto-tenue transition-transform duration-150 group-open:rotate-180"
                />
              </summary>
              {ficha ? (
                <>
                  <div className="mt-2">
                    {ficha.datos.map((dato, indice) => {
                      const clave = `d.${elegido.id}.${indice}`;
                      return (
                        <Link
                          key={clave}
                          href={verCita(clave)}
                          scroll={false}
                          aria-current={cita?.clave === clave ? "true" : undefined}
                          className={cx(
                            elegible(cita?.clave === clave),
                            "-mx-3 grid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 px-3 py-2",
                          )}
                        >
                          <span className="text-texto-suave">{nombreDeCampo(dato.campo)}</span>
                          <span>{valorLegible(dato.campo, dato.valor)}</span>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-3 border-t border-borde pt-3">
                    {ficha.firmas.length === 0 ? (
                      <p className="text-texto-suave">No se encontró ningún espacio para firmar.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {ficha.firmas.map((firma, indice) => (
                          <li key={indice}>
                            <Punto punto={firma.presente ? "bg-bien" : "bg-mal"} className="whitespace-normal">
                              {`${conMayuscula(firma.quien)} ${firma.presente ? "firmó" : "no firmó"}`}
                            </Punto>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <p className="mt-2 text-texto-suave">
                  {elegido.origen !== "redactado"
                    ? "El agente todavía no lo ha leído."
                    : elegido.enviadoAFirmaEn
                      ? "Lo redactó el agente y ya se envió a firma al trabajador."
                      : "Es un borrador redactado por el agente. Falta firmarlo."}
                </p>
              )}
            </details>
          )}

          {asignacion.correcciones.length > 0 && (
            <section className={TARJETA}>
              <h2 className={titulo}>Correcciones</h2>
              <ul className="mt-3 space-y-4">
                {asignacion.correcciones.map((correccion) => (
                  <li key={correccion.id}>
                    <p>
                      {correccion.usuario.nombre} lo cambió
                      {correccion.estadoAnterior && ` de ${NOMBRE_DE_VEREDICTO[correccion.estadoAnterior].toLowerCase()}`} a{" "}
                      {correccion.estadoNuevo ? NOMBRE_DE_VEREDICTO[correccion.estadoNuevo].toLowerCase() : "otro criterio"} el{" "}
                      {momentoCorto(correccion.creadaEn)}.
                    </p>
                    <p className="mt-0.5 text-texto-suave">«{correccion.motivo}»</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {historiaDelLegajo}

          {!esContratista && (
            <p>
              <a href={`/legajo/${asignacion.id}/respaldo`} className={boton("secundario", "chico")}>
                Descargar el respaldo de este legajo
              </a>
            </p>
          )}

          <p className="px-1 text-13 text-texto-tenue">
            Contrato marco: {contratoMarco.faena ?? "faena sin leer"}, del {fechaCorta(contratoMarco.fechaInicio)} al{" "}
            {fechaCorta(contratoMarco.fechaTermino)}.
          </p>
        </div>
        )}
      </div>
    </Marco>
  );
}
