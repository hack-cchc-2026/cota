import { FileSearch } from "lucide-react";
import { BotonDeEnvio } from "@/app/_ui/BotonDeEnvio";
import Link from "next/link";
import { CONSECUENCIA, REVISION_DETENIDA, type Consecuencia } from "@/app/_ui/consecuencia";
import { areaDeTexto, boton, cx, enlace } from "@/app/_ui/estilos";
import {
  conMayuscula,
  haceDias,
  juntar,
  momentoCorto,
  NOMBRE_DE_INGRESO,
  nombreDeCampo,
  nombreDeRegla,
  resumirFalta,
  valorLegible,
} from "@/app/_ui/formato";
import { plantillaDe } from "@/app/_ui/campos";
import { SE_IMPRIME } from "@/app/_ui/hoja";
import { Pildora } from "@/app/_ui/Tarjeta";
import type { Documento } from "@/prisma/generated/client";
import { completarBorrador, enviarAFirma } from "./acciones";
import { CompletarConCampos } from "./CompletarConCampos";
import { fichaDe, type Cita, type Legajo } from "./datos";
import { tieneEspacios } from "./fallas";
import { Subir } from "./Subir";

const TARJETA = "overflow-hidden rounded-bloque border border-borde bg-superficie";
const MARCA: Partial<Record<Consecuencia, string>> = { no_entra: "before:bg-mal", falta: "before:bg-ojo" };

type Hallazgo = Legajo["hallazgos"][number];

/** Lo que el agente dejó escrito para la constructora, dicho a quien tiene que hacerlo. */
function solucionDe({ arregloTipo, arregloResumen }: Hallazgo): string | null {
  if (!arregloResumen) return null;
  if (arregloTipo === "pedir_firma") return "Sube el documento con la firma que falta";
  return conMayuscula(arregloResumen.replace(/^Pedir (al contratista )?/i, "Sube "));
}

/** Un problema por regla: qué falla, dónde lo dice el documento y cómo se corrige. */
function problemasDe(hallazgos: Hallazgo[], nombre: string) {
  const porRegla = new Map<string, Hallazgo[]>();
  for (const hallazgo of hallazgos) porRegla.set(hallazgo.regla, [...(porRegla.get(hallazgo.regla) ?? []), hallazgo]);
  return [...porRegla].map(([regla, grupo]) => {
    const completa = juntar(grupo.map(({ descripcion }) => descripcion));
    return {
      regla,
      completa,
      corta: resumirFalta(completa, nombre),
      citas: grupo.flatMap(({ evidencias }) => evidencias.filter((evidencia) => evidencia.clase === "cita")),
      solucion: juntar([...new Set(grupo.map(solucionDe).filter((solucion) => solucion !== null))]),
      borradorId: grupo.find(({ arregloDocumentoId }) => arregloDocumentoId)?.arregloDocumentoId ?? null,
      // Si lo que falta es una firma, el documento que hay que firmar.
      porFirmar:
        grupo
          .filter(({ arregloTipo }) => arregloTipo === "pedir_firma")
          .flatMap(({ evidencias }) => evidencias.map((evidencia) => evidencia.documentoId))
          .find((id) => id != null) ?? null,
    };
  });
}

/** Hay un problema abierto que se corrige subiendo un anexo. */
export const pideAnexo = (hallazgos: Hallazgo[]) => hallazgos.some(({ arregloTipo }) => arregloTipo === "anexo");

const cuantasCosas = (n: number) => (n === 1 ? "una cosa" : `${n} cosas`);

/** La carpeta vista por el contratista: primero qué detiene a su trabajador y cómo se corrige. */
export function ParaCorregir({
  legajo,
  consecuencia,
  enRevision,
  detenida = false,
  cita,
  elegido,
}: {
  legajo: Legajo;
  consecuencia: Consecuencia;
  enRevision: boolean;
  /** La última revisión no terminó: los documentos nuevos esperan que alguien pida intentarlo de nuevo. */
  detenida?: boolean;
  cita: Cita | null;
  elegido: Documento | undefined;
}) {
  const { asignacion, documentos, hallazgos } = legajo;
  const carpeta = `/legajo/${asignacion.id}`;
  const verCita = (clave: string) => `${carpeta}?cita=${encodeURIComponent(clave)}`;
  const detenido = consecuencia === "no_entra" || consecuencia === "falta";
  const problemas = detenido && !enRevision ? problemasDe(hallazgos, asignacion.trabajador.nombre) : [];
  const propuesta = asignacion.propuestas[0];
  const subir = {
    asignacionId: asignacion.id,
    trabajador: asignacion.trabajador.nombre,
    documentos,
    pideAnexo: pideAnexo(hallazgos),
  };
  const estaAqui = (documentoId: string) => documentos.some(({ id }) => id === documentoId);
  // Una cita puede venir de un documento que no es de esta carpeta, como el libro de asistencia.
  const dondeDice = (documentoId: string, pagina: number) => {
    const documento = documentos.find(({ id }) => id === documentoId);
    if (!documento) return "Ver lo que dice el registro";
    return `Ver en ${documento.tipo === "contrato_marco" ? "Contrato marco" : documento.nombre}, página ${pagina}`;
  };

  const ficha = elegido ? fichaDe(elegido) : null;
  const anexoFirmado = documentos.some((d) => {
    const firmas = d.tipo === "anexo" ? fichaDe(d)?.firmas.filter((f) => f.presente).map((f) => f.quien) : null;
    return firmas?.includes("empleador") && firmas.includes("trabajador");
  });
  // Un dato leído que aparece en la cita de un problema es justo el que no calza.
  const citadas = hallazgos.flatMap(({ evidencias }) => evidencias.filter((evidencia) => evidencia.clase === "cita"));
  const noCalza = (texto: string) =>
    citadas.some((citada) => citada.documentoId === elegido?.id && (citada.texto.includes(texto) || texto.includes(citada.texto)));

  return (
    <div className="min-w-0 space-y-4">
      <section className={TARJETA}>
        <header
          className={cx(
            "relative px-5 py-4 before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
            detenida ? "before:bg-mal" : MARCA[consecuencia],
          )}
        >
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {consecuencia === "no_entra" ? (
              <span className="inline-flex h-6 items-center rounded-full bg-mal px-2.5 text-13 font-medium whitespace-nowrap text-white">
                No puede entrar
              </span>
            ) : detenida ? (
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-mal-suave px-2.5 text-13 font-medium whitespace-nowrap">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-mal" />
                Revisión detenida
              </span>
            ) : (
              <Pildora consecuencia={consecuencia} />
            )}
            {detenido && asignacion.veredictoEn && (
              <span className="text-13 text-texto-tenue tabular-nums">{haceDias(asignacion.veredictoEn)}</span>
            )}
          </p>
          <h2 className="mt-2.5 text-19 font-medium text-balance">
            {problemas.length > 0
              ? consecuencia === "no_entra"
                ? `Para que entre a la obra hay que corregir ${cuantasCosas(problemas.length)}`
                : `Para que entre a la obra falta completar ${cuantasCosas(problemas.length)}`
              : detenida
                ? REVISION_DETENIDA.nombre
                : CONSECUENCIA[consecuencia].nombre}
          </h2>
          {problemas.length === 0 && (
            <>
              {asignacion.veredicto === "apto" && !enRevision && anexoFirmado && (
                <p className="mt-2 font-medium">El anexo ya está firmado por los dos.</p>
              )}
              <p className="mt-1 text-texto-suave">{(detenida ? REVISION_DETENIDA : CONSECUENCIA[consecuencia]).sigue("contratista", false)}</p>
              {detenido && asignacion.veredictoRazon && <p className="mt-2">{asignacion.veredictoRazon}</p>}
              {asignacion.ingreso !== "pendiente" && (
                <p className="mt-2 text-texto-suave">
                  Ingreso {NOMBRE_DE_INGRESO[asignacion.ingreso].toLowerCase()}
                  {propuesta?.decididaPor && ` por ${propuesta.decididaPor.nombre}`}
                  {asignacion.ingresoDecididoEn && ` el ${momentoCorto(asignacion.ingresoDecididoEn)}`}.
                  {propuesta?.motivoDecision && ` «${propuesta.motivoDecision}»`}
                </p>
              )}
              {consecuencia === "sin_documentos" && (
                <div className="mt-4">
                  <Subir {...subir} abrir="Cargar documentos" variante="principal" />
                </div>
              )}
            </>
          )}
        </header>

        {problemas.length > 0 && (
          <ul className="border-t border-borde">
            {problemas.map((problema, indice) => {
              const borrador = documentos.find(({ id }) => id === problema.borradorId);
              // Un mismo anexo suele arreglar varios problemas: se completa y se envía una sola vez, en el primero.
              const repetido = problema.borradorId !== null && problemas.findIndex(({ borradorId }) => borradorId === problema.borradorId) < indice;
              const hayBorrador = borrador != null;
              const enviado = borrador?.enviadoAFirmaEn ?? null;
              // El borrador se lee antes de enviarlo: el botón de enviar aparece recién al tenerlo a la vista.
              const viendoBorrador = hayBorrador && elegido?.id === borrador.id;
              // El agente deja en blanco lo que no sabe: con espacios sin llenar no se puede enviar.
              const porCompletar = Boolean(borrador?.texto && tieneEspacios(borrador.texto));
              const que = borrador?.tipo === "contrato_trabajo" ? "contrato" : borrador?.tipo === "anexo" ? "anexo" : "documento";
              // Un contrato al que le falta una firma se puede imprimir para firmarlo en papel.
              const porFirmar = documentos.find(
                ({ id, tipo, texto, mime }) =>
                  id === problema.porFirmar && (SE_IMPRIME as readonly string[]).includes(tipo) && (texto || mime === "text/plain"),
              );
              return (
                <li key={problema.regla} className="border-b border-borde px-5 py-4 last:border-b-0">
                  <h3 className="text-16 font-medium">{nombreDeRegla(problema.regla)}</h3>
                  <p className="mt-0.5 text-texto-suave">{problema.corta}</p>
                  {problema.citas.length > 0 && (
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {problema.citas
                        // De un documento que no está en la carpeta basta una cita.
                        .filter((evidencia, indice, todas) => estaAqui(evidencia.documentoId) || todas.findIndex((otra) => !estaAqui(otra.documentoId)) === indice)
                        .map((evidencia) => {
                        const elegida = cita?.clave === evidencia.clave;
                        return (
                          <li key={evidencia.clave}>
                            <Link
                              href={verCita(evidencia.clave)}
                              scroll={false}
                              aria-current={elegida ? "true" : undefined}
                              title={`«${evidencia.texto}»`}
                              className={cx(
                                "inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-13 transition-colors duration-150",
                                elegida
                                  ? "border-primario bg-primario-suave text-primario"
                                  : "border-borde text-texto-suave hover:border-borde-fuerte hover:text-texto",
                              )}
                            >
                              <FileSearch size={14} strokeWidth={1.75} aria-hidden className="shrink-0" />
                              <span className="truncate">{dondeDice(evidencia.documentoId, evidencia.pagina)}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {problema.solucion && repetido && (
                    <p className="mt-2.5 text-15 text-texto-suave">Se corrige con el mismo {que} de arriba.</p>
                  )}
                  {problema.solucion && !repetido && (
                    <div className="mt-3.5 rounded-fila bg-primario-suave p-4">
                      <p className="text-13 font-medium text-primario">Cómo se corrige</p>
                      <p className="mt-1 font-medium">{problema.solucion}</p>
                      {hayBorrador && !enviado && !porCompletar && (
                        <p className="mt-1 text-15 text-texto-suave">Ya te escribí el {que}. Léelo y envíalo a firma.</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {hayBorrador && !enviado && !viendoBorrador && (
                          <Link href={`${carpeta}?doc=${problema.borradorId}`} scroll={false} className={boton("principal")}>
                            {porCompletar ? `Completar el ${que}` : `Ver el ${que} listo`}
                          </Link>
                        )}
                        {hayBorrador && !enviado && viendoBorrador && !porCompletar && (
                          <form action={enviarAFirma.bind(null, asignacion.id, borrador.id)}>
                            <BotonDeEnvio className={boton("principal")}>Enviar a firma</BotonDeEnvio>
                          </form>
                        )}
                        {hayBorrador && !enviado && viendoBorrador && !porCompletar && (
                          <a href={`/documentos/${borrador.id}/imprimir?abrir=1`} target="_blank" className={boton("secundario")}>
                            Imprimir para firmar en papel
                          </a>
                        )}
                        <Subir
                          {...subir}
                          abrir={hayBorrador ? "Subirlo firmado" : "Subir el documento"}
                          variante={hayBorrador ? "secundario" : "principal"}
                        />
                        {porFirmar && !hayBorrador && (
                          <a href={`/documentos/${porFirmar.id}/imprimir?abrir=1`} target="_blank" className={boton("secundario")}>
                            Imprimir para firmar en papel
                          </a>
                        )}
                      </div>
                      {enviado ? (
                        <p className="mt-2.5 text-15 text-texto-suave">
                          Enviado a firma el {momentoCorto(enviado)}. Falta que el trabajador lo firme en su carpeta.
                        </p>
                      ) : (
                        viendoBorrador && (
                          <>
                            <p className="mt-2.5 text-13 text-texto-suave">
                              {porCompletar
                                ? `El agente escribió lo que dice el contrato marco y dejó en blanco lo que decides tú. Llena estos datos: el ${que} se arma solo. Después envíalo a firma o imprímelo para firmarlo en papel.`
                                : "Si estás de acuerdo con el texto, envíalo a firma: firmas tú como empleador y al trabajador le aparece en su carpeta. Después ya no se cambia. La firma es simulada en esta demostración. También puedes imprimirlo y subirlo firmado."}
                            </p>
                            {borrador.texto && porCompletar && (
                              <CompletarConCampos
                                plantilla={plantillaDe(borrador.texto)}
                                que={que}
                                guardar={completarBorrador.bind(null, asignacion.id, borrador.id)}
                              />
                            )}
                            {borrador.texto && (
                              <details className="mt-3">
                                <summary className={cx(enlace, "flex min-h-9 cursor-pointer list-none items-center text-15 [&::-webkit-details-marker]:hidden")}>
                                  {`Cambiar el texto completo del ${que}`}
                                </summary>
                                <form action={completarBorrador.bind(null, asignacion.id, borrador.id)} className="mt-1">
                                  <textarea
                                    name="texto"
                                    required
                                    rows={14}
                                    defaultValue={borrador.texto}
                                    aria-label={`Texto del ${que}`}
                                    className={cx(areaDeTexto, "bg-superficie font-mono text-13")}
                                  />
                                  <button className={cx(boton("secundario"), "mt-2")}>Guardar el texto</button>
                                </form>
                              </details>
                            )}
                          </>
                        )
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {problemas.length > 0 && (
          <p className="border-t border-borde px-5 py-3 text-13 text-texto-tenue">
            Con lo que subas, el agente revisa la carpeta de nuevo. El ingreso lo aprueba una persona de la constructora.
          </p>
        )}
      </section>

      {elegido && (
        <section aria-labelledby="lectura" className={TARJETA}>
          <header className="px-5 pt-4 pb-3">
            <h2 id="lectura" className="text-16 font-medium">
              Lo que leyó el agente
            </h2>
            <p className="mt-0.5 text-13 text-texto-suave">
              {ficha
                ? `${elegido.tipo === "contrato_marco" ? "Contrato marco" : elegido.nombre}${elegido.leidoEn ? `, leído el ${momentoCorto(elegido.leidoEn)}` : ""}. Toca un dato para verlo marcado en el documento.`
                : elegido.origen !== "redactado"
                  ? "El agente todavía no lo ha leído."
                  : elegido.enviadoAFirmaEn
                    ? "Lo redactó el agente y ya se envió a firma al trabajador."
                    : "Es un borrador redactado por el agente. Falta firmarlo."}
            </p>
          </header>
          {ficha && (
            <>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-borde bg-realce px-5 py-2 font-mono text-[0.75rem] text-texto-suave">
                <span>ficha.{elegido.tipo}</span>
                <span>{ficha.datos.length} campos</span>
                <span>{ficha.firmas.length} firmas</span>
              </p>
              <ul>
                {ficha.datos.map((dato, indice) => {
                  const clave = `d.${elegido.id}.${indice}`;
                  const elegida = cita?.clave === clave;
                  const falla = noCalza(dato.texto);
                  return (
                    <li key={clave} className="border-b border-borde last:border-b-0">
                      <Link
                        href={verCita(clave)}
                        scroll={false}
                        aria-current={elegida ? "true" : undefined}
                        className={cx(
                          "grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-3 px-5 py-2.5 transition-colors duration-150 focus-visible:-outline-offset-2",
                          elegida ? "bg-primario-suave" : "hover:bg-realce",
                        )}
                      >
                        <span className="text-13 text-texto-suave">{nombreDeCampo(dato.campo)}</span>
                        <span className="min-w-0">
                          {valorLegible(dato.campo, dato.valor)}
                          {falla && (
                            <span className="ml-2 inline-flex h-5 items-center rounded-full bg-mal-suave px-2 text-13 whitespace-nowrap">
                              No calza
                            </span>
                          )}
                        </span>
                        <span className="text-13 text-texto-tenue tabular-nums">pág. {dato.pagina}</span>
                      </Link>
                    </li>
                  );
                })}
                {ficha.firmas.map((firma, indice) => (
                  <li
                    key={`firma-${indice}`}
                    className="grid grid-cols-[8rem_minmax(0,1fr)_auto] items-baseline gap-3 border-t border-borde px-5 py-2.5"
                  >
                    <span className="text-13 text-texto-suave">Firma</span>
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span
                        aria-hidden
                        className={cx("size-2 shrink-0 translate-y-[-1px] rounded-full", firma.presente ? "bg-bien" : "bg-mal")}
                      />
                      {`${conMayuscula(firma.quien)} ${firma.presente ? "firmó" : "no firmó"}`}
                    </span>
                    <span className="text-13 text-texto-tenue tabular-nums">pág. {firma.pagina}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}
    </div>
  );
}
