import { AlertTriangle, Check, Clock, Hourglass, User } from "lucide-react";
import Link from "next/link";
import { Campos } from "./CamposDeFicha";
import { areaDeTexto, boton, cx, enlace, rotulo } from "./estilos";
import { conMayuscula, diaCorto } from "./formato";
import { deMediacion } from "./mediacion";
import { enPuntos } from "./parte";
import type { Historia } from "./historia";

/**
 * Un caso tal como lo muestra la pantalla: algo que el agente encontró y de lo que se hace cargo.
 * Es la forma de la tarjeta, no la del dato guardado: cuando el caso exista en `lib/tipos/`, se
 * arma esta forma a partir de él.
 */
export type Caso = {
  id: string;
  /** Qué pasa, en una frase y en una explicación corta. */
  titulo: string;
  detalle: string;
  /** De quién es y en qué obra. */
  lugar: string;
  /** Qué tan grave es: lo que impide un ingreso, lo que vence o falta, lo que ya está resuelto. */
  tono: "mal" | "ojo" | "bien";
  sello: string;
  consecuencia: string;
  /**
   * Lo que pasó en el caso, del más antiguo al más nuevo. Lo del agente va en primera persona;
   * lo que respondió una persona se marca para que se lea el ida y vuelta.
   */
  pasos: { cuando: Date; texto: string; dePersona?: boolean }[];
  /** El caso contado por fecha: lo que pasó, qué espera ahora y qué viene después. */
  historia: Historia;
  /** Cómo terminó, si ya está cerrado, y quién aprobó lo que se hizo. */
  cierre?: { texto: string; aprobo?: string };
  /** Lo que propone y espera una decisión. Sin propuesta, el caso no le pide nada a quien mira. */
  propuesta: {
    texto: string;
    aprobar: string;
    /** Si le toca decidirla a quien mira. Cuando no, se dice quién la decide, si alguien la decide. */
    decide: boolean;
    laDecide?: string;
    /** A quién le llega lo que proponga en cambio quien rechaza. */
    otraParte?: string;
    /** Algo que conviene saber antes de aprobar: por ejemplo, que la firma es simulada. */
    nota?: string;
  } | null;
  siNoRespondes: string;
  /** Lo que el agente dejó redactado para este caso, listo para leer antes de aprobar. */
  documentos: { id: string; nombre: string; texto: string | null; /** Quiénes ya lo firmaron. */ firmas: string[] }[];
  /** Una corrección anterior de esta obra que el agente aplicó aquí. */
  reglaAplicada?: string;
};

const TARJETA = "relative overflow-hidden rounded-bloque border border-borde bg-superficie before:absolute before:inset-y-0 before:left-0 before:w-[3px]";
const BARRA = { mal: "before:bg-mal", ojo: "before:bg-ojo", bien: "before:bg-bien" } as const;
const SELLO = {
  mal: "bg-mal text-white",
  ojo: "bg-ojo-suave text-texto",
  bien: "bg-bien-suave text-texto",
} as const;
const PUNTO = { mal: "bg-mal", ojo: "bg-ojo", bien: "bg-bien" } as const;

function Sello({ caso }: { caso: Caso }) {
  return (
    <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap", SELLO[caso.tono])}>{caso.sello}</span>
  );
}

/** Lo que respondió una persona: quién y qué hizo, y debajo sus palabras, apartadas con una línea. */
function DePersona({ texto }: { texto: string }) {
  const [, quien, dicho] = texto.match(/^(.*?):\s*«(.*)»\s*$/s) ?? [];
  if (!quien || !dicho) return <span className="text-15 font-medium">{texto}</span>;
  // Un rechazo con contrapropuesta trae dos citas: lo que dijo y lo que le propuso a la otra parte.
  const [motivo, contrapropuesta] = dicho.split(/»\s*Propuso a la otra parte:\s*«/);
  const cita = "mt-1 block border-l-2 border-borde-fuerte pl-2.5 text-texto-suave";
  return (
    <span className="text-15">
      <span className="font-medium">{quien}</span>
      <span className={cita}>{motivo}</span>
      {contrapropuesta && (
        <>
          <span className="mt-2 block font-medium">Propuso a la otra parte</span>
          <span className={cita}>{contrapropuesta}</span>
        </>
      )}
    </span>
  );
}

const MARCA = "flex size-6 items-center justify-center rounded-full";
const AHORA = {
  tuyo: { color: "bg-primario text-white", Icono: User },
  espera: { color: "bg-ojo-suave text-texto", Icono: Hourglass },
  mal: { color: "bg-mal text-white", Icono: AlertTriangle },
} as const;

/** La historia del caso de arriba hacia abajo: lo que pasó con su fecha, lo que espera ahora y lo que sigue. */
function HistoriaDelCaso({ historia: { hechos, ahora, despues } }: { historia: Historia }) {
  const fila = "relative grid grid-cols-[1.5rem_3.75rem_minmax(0,1fr)] gap-x-2.5 pb-3.5 text-15 last:pb-0";
  // La línea que une cada marca con la siguiente; la última no la lleva.
  const linea = "before:absolute before:top-7 before:bottom-1 before:left-3 before:w-px before:bg-borde-fuerte last:before:hidden";
  const fecha = "leading-6 text-13 text-texto-suave tabular-nums";
  const marca = ahora && AHORA[ahora.tono];
  return (
    <ol>
      {hechos.map((hecho, indice) => (
        <li key={indice} className={cx(fila, linea)}>
          <span aria-hidden className={cx(MARCA, hecho.dePersona ? "bg-hundido text-texto" : "bg-bien-suave text-texto")}>
            {hecho.dePersona ? <User size={14} strokeWidth={2} /> : <Check size={14} strokeWidth={2} />}
          </span>
          <span className={fecha}>{diaCorto(hecho.cuando)}</span>
          {hecho.dePersona ? (
            <DePersona texto={hecho.texto} />
          ) : (
            <span>
              {/* Quién habla se dice una vez, al empezar cada tramo del agente. */}
              {(indice === 0 || hechos[indice - 1]?.dePersona) && <span className="font-medium">Agente: </span>}
              {hecho.texto}
            </span>
          )}
        </li>
      ))}
      {ahora && marca && (
        <li aria-current="step" className={cx(fila, linea)}>
          <span aria-hidden className={cx(MARCA, marca.color)}>
            <marca.Icono size={14} strokeWidth={2} />
          </span>
          <span className={cx(fecha, "font-medium text-texto")}>Ahora</span>
          <span className="font-medium">{ahora.texto}</span>
        </li>
      )}
      {despues && (
        <li className={cx(fila, linea)}>
          <span aria-hidden className={cx(MARCA, "border border-dashed border-borde-fuerte text-texto-suave")}>
            <Clock size={14} strokeWidth={2} />
          </span>
          <span className={fecha}>{despues.cuando ? diaCorto(despues.cuando) : "Después"}</span>
          <span className="text-texto-suave">
            {despues.rotulo}: {despues.texto}
          </span>
        </li>
      )}
    </ol>
  );
}

/** Un caso en la lista: qué pasa, de quién es y en qué está. El elegido se ve al lado. */
export function FilaDeCaso({ caso, href, elegido }: { caso: Pick<Caso, "titulo" | "lugar" | "tono" | "sello">; href: string; elegido: boolean }) {
  return (
    <li className="border-t border-borde first:border-t-0">
      <Link
        href={href}
        aria-current={elegido ? "true" : undefined}
        className={cx("block px-4 py-3 transition-colors duration-150", elegido ? "bg-primario-suave" : "hover:bg-hundido/60")}
      >
        <span className="block font-medium text-pretty">{caso.titulo}</span>
        <span className="mt-0.5 block text-13 text-texto-suave">{caso.lugar}</span>
        <span className="mt-1.5 flex items-center gap-2 text-13">
          <span aria-hidden className={cx("size-2 shrink-0 rounded-full", PUNTO[caso.tono])} />
          {caso.sello}
        </span>
      </Link>
    </li>
  );
}

/**
 * Un caso entero, siempre con la misma forma: qué pasa, qué consecuencia tiene, su historia por
 * fecha y qué propone el agente. Si ya se cerró, dice cómo terminó. Sin `decidir`, los botones se
 * muestran apagados: sirve para ver la tarjeta antes de que los casos se guarden.
 */
export function TarjetaDeCaso({
  caso,
  verDocumento,
  decidir,
  observar,
}: {
  caso: Caso;
  /** La dirección que abre al lado un documento redactado, por su id. */
  verDocumento: (documentoId: string) => string;
  decidir?: { aprobar: (datos: FormData) => Promise<void>; rechazar: (datos: FormData) => Promise<void> };
  /** Solo la constructora: dejarle una observación al contratista dentro del caso. */
  observar?: { enviar: (datos: FormData) => Promise<void>; para: string };
}) {
  const [primero] = caso.documentos;
  const puntos = enPuntos(caso.detalle);
  const mediada = caso.propuesta ? deMediacion(caso.propuesta.texto) : null;
  const otraParte = caso.propuesta?.otraParte ?? "la otra parte";
  return (
    <article aria-labelledby={`caso-${caso.id}`} className={cx(TARJETA, BARRA[caso.tono], "@container pb-5")}>
      <header className="px-5 pt-4">
        <Sello caso={caso} />
        <h2 id={`caso-${caso.id}`} className="mt-2 text-22 font-medium text-balance">
          {caso.titulo}
        </h2>
        <p className="mt-0.5 text-15 text-texto-suave">{caso.lugar}</p>
      </header>

      <div className="mt-4 border-t border-borde px-5 py-4">
        <Campos
          campos={[
            caso.cierre && { rotulo: "Cómo terminó", valor: caso.cierre.texto },
            {
              rotulo: "Qué pasa",
              valor: puntos ? (
                <>
                  {puntos.antes}
                  <ol className="my-1.5 list-decimal space-y-1 pl-5 marker:text-texto-tenue">
                    {puntos.puntos.map((punto) => (
                      <li key={punto} className="pl-1">
                        {punto}
                      </li>
                    ))}
                  </ol>
                  {puntos.despues}
                </>
              ) : (
                caso.detalle
              ),
            },
            { rotulo: "Consecuencia", valor: caso.consecuencia },
            caso.reglaAplicada !== undefined && { rotulo: "Criterio de la obra", valor: caso.reglaAplicada },
            primero && {
              rotulo: caso.documentos.length === 1 ? "Documento" : "Documentos",
              valor: caso.documentos.map(({ id, nombre }) => (
                <Link key={id} href={verDocumento(id)} scroll={false} className={cx(enlace, "block w-fit max-md:py-1.5")}>
                  {nombre}
                </Link>
              )),
            },
            caso.cierre?.aprobo !== undefined && { rotulo: "Lo aprobó", valor: `${caso.cierre.aprobo}.` },
          ]}
        />
      </div>

      <section aria-label="Historia del caso" className="border-t border-borde px-5 py-4">
        <h3 className="mb-3 font-medium">Historia del caso</h3>
        <HistoriaDelCaso historia={caso.historia} />
      </section>

      {caso.propuesta && (
        <div className="mx-5 rounded-fila bg-primario-suave px-4 py-3.5">
          <h3 className="text-13 font-medium text-primario">{mediada ? `Lo propone ${mediada.quienPropone}` : caso.cierre ? "Qué propuso el agente" : "Qué propone el agente"}</h3>
          <p className="mt-1 max-w-[72ch] font-medium">{mediada ? mediada.propuesta : caso.propuesta.texto}</p>
          {mediada && (
            <div className="mt-3 border-t border-primario/15 pt-3">
              <h3 className="text-13 font-medium text-primario">Opinión del agente</h3>
              <p className="mt-1 max-w-[72ch]">{conMayuscula(mediada.opinion)}</p>
              {mediada.citas.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {mediada.citas.map((cita) => (
                    <li key={cita} className="max-w-[72ch] border-l-2 border-primario/30 pl-2.5 text-13 text-texto-suave">
                      {cita}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {!caso.propuesta.decide && caso.propuesta.laDecide && (
            <p className="mt-2 text-15 text-texto-suave">La decide {caso.propuesta.laDecide}.</p>
          )}
          {caso.propuesta.decide && (
            <div className="mt-3 flex flex-wrap items-start gap-x-3 gap-y-2">
              <form action={decidir?.aprobar}>
                <button disabled={!decidir} className={boton("principal")}>
                  {caso.propuesta.aprobar}
                </button>
              </form>
              <details className="group min-w-0">
                <summary className={cx(boton("secundario"), "list-none [&::-webkit-details-marker]:hidden")}>Rechazar o proponer otra cosa</summary>
                <form action={decidir?.rechazar} className="mt-3 w-[28rem] max-w-full">
                  <label className={rotulo}>
                    Por qué no
                    <textarea name="motivo" required minLength={10} maxLength={500} rows={2} className={areaDeTexto} />
                  </label>
                  <p className="mt-1.5 text-13 text-texto-suave">
                    Lo lee solo tu lado. Queda como criterio de esta obra: lo tomo en cuenta la próxima vez.
                  </p>
                  <label className={cx(rotulo, "mt-3")}>
                    Qué propones en cambio <span className="font-normal text-texto-tenue">(si quieres)</span>
                    <textarea name="contrapropuesta" minLength={10} maxLength={500} rows={2} className={areaDeTexto} />
                  </label>
                  <p className="mt-1.5 text-13 text-texto-suave">
                    Esto sí le llega a {otraParte}: lo reviso y se lo propongo con mi opinión.
                  </p>
                  <button disabled={!decidir} className={cx(boton("secundario", "chico"), "mt-2.5")}>
                    Rechazar la propuesta
                  </button>
                </form>
              </details>
            </div>
          )}
          {caso.propuesta.decide && caso.propuesta.nota && <p className="mt-2 text-13 text-texto-suave">{caso.propuesta.nota}</p>}
        </div>
      )}

      {observar && (
        <details className="mx-5 mt-3">
          <summary className={cx(boton("secundario", "chico"), "list-none [&::-webkit-details-marker]:hidden")}>
            Dejar una observación a {observar.para}
          </summary>
          <form action={observar.enviar} className="mt-3 w-[28rem] max-w-full">
            <label className={rotulo}>
              Observación
              <textarea name="observacion" required minLength={10} maxLength={500} rows={2} className={areaDeTexto} />
            </label>
            <p className="mt-1.5 text-13 text-texto-suave">
              La lee {observar.para} dentro de este caso, y yo le digo qué tiene que hacer con ella.
            </p>
            <button className={cx(boton("secundario", "chico"), "mt-2.5")}>Enviar la observación</button>
          </form>
        </details>
      )}

    </article>
  );
}
