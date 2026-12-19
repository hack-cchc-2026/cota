import Link from "next/link";
import { areaDeTexto, boton, cx, enlace, rotulo } from "./estilos";
import { diaCorto } from "./formato";
import { enPuntos } from "./parte";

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
  /** Qué tan grave es: lo que impide un ingreso, lo que vence o falta, lo que ya está resuelto. */
  tono: "mal" | "ojo" | "bien";
  sello: string;
  consecuencia: string;
  /** Lo que el agente ya hizo, del más antiguo al más nuevo, en primera persona. */
  pasos: { cuando: Date; texto: string }[];
  /** Lo que propone y espera una decisión. Sin propuesta, el caso no le pide nada a quien mira. */
  propuesta: {
    texto: string;
    aprobar: string;
    /** Si le toca decidirla a quien mira. Cuando no, se dice quién la decide, si alguien la decide. */
    decide: boolean;
    laDecide?: string;
    /** Algo que conviene saber antes de aprobar: por ejemplo, que la firma es simulada. */
    nota?: string;
  } | null;
  siNoRespondes: string;
  /** Lo que el agente dejó redactado para este caso, listo para leer antes de aprobar. */
  documentos: { id: string; nombre: string; texto: string | null }[];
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
const parte = "text-13 font-medium text-texto-suave";

function Sello({ caso }: { caso: Caso }) {
  return (
    <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap", SELLO[caso.tono])}>{caso.sello}</span>
  );
}

/** Un caso cerrado en una fila: qué pasa y qué espera, para abrirlo. */
export function FilaDeCaso({ caso, href }: { caso: Caso; href: string }) {
  return (
    <Link
      href={href}
      scroll={false}
      className={cx(TARJETA, BARRA[caso.tono], "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-3.5 transition-colors duration-150 hover:bg-realce")}
    >
      <span className="min-w-0">
        <span className="block font-medium text-pretty">{caso.titulo}</span>
        <span className="mt-0.5 block text-15 text-texto-suave">
          {caso.propuesta ? `Propongo: ${caso.propuesta.texto}` : (caso.pasos.at(-1)?.texto ?? caso.consecuencia)}
        </span>
      </span>
      <Sello caso={caso} />
    </Link>
  );
}

/**
 * Un caso abierto, siempre con la misma forma: qué pasa, qué consecuencia tiene, qué hizo ya el
 * agente, qué propone y qué pasa si nadie responde. Sin `decidir`, los botones se muestran
 * apagados: sirve para ver la tarjeta antes de que los casos se guarden.
 */
export function TarjetaDeCaso({
  caso,
  verDocumento,
  decidir,
}: {
  caso: Caso;
  /** La dirección que abre al lado un documento redactado, por su id. */
  verDocumento: (documentoId: string) => string;
  decidir?: { aprobar: (datos: FormData) => Promise<void>; rechazar: (datos: FormData) => Promise<void> };
}) {
  const [primero] = caso.documentos;
  const puntos = enPuntos(caso.detalle);
  return (
    <article aria-labelledby={`caso-${caso.id}`} className={cx(TARJETA, BARRA[caso.tono], "@container")}>
      <header className="px-5 pt-4">
        <Sello caso={caso} />
        <h2 id={`caso-${caso.id}`} className="mt-2 text-22 font-medium text-balance">
          {caso.titulo}
        </h2>
        {puntos ? (
          <div className="mt-1 max-w-[72ch] text-texto-suave">
            <p>{puntos.antes}</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 marker:text-texto-tenue">
              {puntos.puntos.map((punto) => (
                <li key={punto} className="pl-1 text-texto">
                  {punto}
                </li>
              ))}
            </ol>
            {puntos.despues && <p className="mt-2">{puntos.despues}</p>}
          </div>
        ) : (
          <p className="mt-1 max-w-[72ch] text-texto-suave">{caso.detalle}</p>
        )}
      </header>

      <div className="grid gap-x-8 gap-y-4 px-5 py-4 @3xl:grid-cols-2">
        <div>
          <h3 className={parte}>Qué consecuencia tiene</h3>
          <p className="mt-1 max-w-[60ch]">{caso.consecuencia}</p>
        </div>
        <div>
          <h3 className={parte}>Qué hice ya</h3>
          <ol className="mt-1">
            {caso.pasos.map((paso, indice) => (
              <li key={indice} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3 border-b border-borde py-1.5 last:border-b-0">
                <span className="text-13 leading-6 text-texto-tenue tabular-nums">{diaCorto(paso.cuando)}</span>
                <span className="text-15">{paso.texto}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {caso.reglaAplicada && (
        <p className="mx-5 mb-4 flex gap-2.5 rounded-fila border border-borde px-4 py-3 text-15">
          <span aria-hidden className="mt-[0.45em] size-2 shrink-0 rounded-full bg-primario" />
          <span className="max-w-[72ch]">
            <span className="font-medium">Apliqué un criterio de esta obra.</span> {caso.reglaAplicada}
          </span>
        </p>
      )}

      {caso.propuesta && (
        <div className="mx-5 rounded-fila bg-primario-suave px-4 py-3.5">
          <h3 className="text-13 font-medium text-primario">Qué propongo</h3>
          <p className="mt-1 max-w-[72ch] font-medium">{caso.propuesta.texto}</p>
          {primero && (
            <p className="mt-1 text-15">
              <Link href={verDocumento(primero.id)} scroll={false} className={enlace}>
                {caso.documentos.length === 1 ? `Leer «${primero.nombre}»` : `Leer los ${caso.documentos.length} documentos`}
                {caso.propuesta.decide ? " antes de aprobar" : ""}
              </Link>
            </p>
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
                <summary className={cx(boton("secundario"), "list-none [&::-webkit-details-marker]:hidden")}>Rechazar con motivo</summary>
                <form action={decidir?.rechazar} className="mt-3 w-96 max-w-full">
                  <label className={rotulo}>
                    Por qué no
                    <textarea name="motivo" required minLength={10} rows={3} className={areaDeTexto} />
                  </label>
                  <p className="mt-1.5 text-13 text-texto-suave">Tu motivo queda como criterio de esta obra: el agente lo toma en cuenta la próxima vez.</p>
                  <button disabled={!decidir} className={cx(boton("secundario", "chico"), "mt-2")}>
                    Rechazar la propuesta
                  </button>
                </form>
              </details>
            </div>
          )}
          {caso.propuesta.decide && caso.propuesta.nota && <p className="mt-2 text-13 text-texto-suave">{caso.propuesta.nota}</p>}
        </div>
      )}

      <p className="mt-4 border-t border-borde px-5 py-3 text-15 text-texto-suave">
        <span className="font-medium text-texto">{caso.propuesta?.decide ? "Si no respondes:" : "Lo que sigue:"}</span> {caso.siNoRespondes}
      </p>
    </article>
  );
}
