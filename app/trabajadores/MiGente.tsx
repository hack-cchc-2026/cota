import { OctagonX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { CONSECUENCIA, esConsecuencia, ORDEN, type Consecuencia } from "@/app/_ui/consecuencia";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, juntar, momentoCorto, nombreDeRegla, resumirFalta } from "@/app/_ui/formato";
import { contarPor, type Persona } from "@/app/_ui/Gente";
import { Iniciales } from "@/app/_ui/Tarjeta";

const BASE = "/trabajadores";
const REJILLA = "@3xl:grid-cols-[minmax(0,0.85fr)_minmax(0,2.15fr)_11.5rem]";
const TOPE_DE_FALTAS = 3;

/** Una falta por regla: su nombre, lo que falla en una frase y si impide entrar. */
function faltasDe({ hallazgos, trabajador }: Persona) {
  const porRegla = new Map<string, { descripciones: string[]; impide: boolean }>();
  for (const { regla, descripcion, gravedad } of hallazgos) {
    const falta = porRegla.get(regla) ?? { descripciones: [], impide: false };
    falta.descripciones.push(descripcion);
    falta.impide ||= gravedad === "no_apto";
    porRegla.set(regla, falta);
  }
  return [...porRegla].map(([regla, { descripciones, impide }]) => {
    const completa = juntar(descripciones);
    return { regla, impide, completa, corta: resumirFalta(completa, trabajador.nombre) };
  });
}

// Los dos grupos que detienen a alguien se dicen fuerte y distinto: uno hay que corregirlo,
// el otro se completa. El resto no apremia.
const URGENTE = {
  no_entra: {
    icono: OctagonX,
    titulo: (n: number) => (n === 1 ? "1 no puede entrar" : `${n} no pueden entrar`),
    detalle: "Hay un problema que impide el ingreso. No entran a la obra hasta que lo corrijas.",
    caja: "border-mal/35",
    banda: "border-mal/20 bg-mal-suave",
    tinta: "text-mal",
  },
  falta: {
    icono: TriangleAlert,
    titulo: (n: number) => (n === 1 ? "A 1 le falta algo para entrar" : `A ${n} les falta algo para entrar`),
    detalle: "Se arregla completando lo que falta. Mientras tanto no entran.",
    caja: "border-ojo/50",
    banda: "border-ojo/30 bg-ojo-suave",
    tinta: "text-texto",
  },
} as const;
type Urgente = keyof typeof URGENTE;
const esUrgente = (consecuencia: Consecuencia): consecuencia is Urgente => consecuencia in URGENTE;

const QUE_TOCA: Record<Exclude<Consecuencia, Urgente>, string> = {
  sin_documentos: "Todavía no cargas su contrato ni sus papeles.",
  en_revision: "El agente está leyendo sus documentos. El resultado aparece aquí cuando termine.",
  por_aprobar: "Tienen todo en regla. Falta que la constructora apruebe el ingreso.",
  rechazado: "Una persona de la constructora rechazó el ingreso.",
  en_obra: "Tienen el ingreso aprobado.",
};

const UN_DIA = 86_400_000;
const DIAS_QUE_APREMIAN = 7;

/** Desde cuándo está detenido: el veredicto o el primer aviso que se tenga, lo más antiguo. */
const detenidoDesde = ({ veredictoEn, avisos }: Persona) =>
  Math.min(...[veredictoEn, avisos[0]?.creadoEn].filter((fecha): fecha is Date => Boolean(fecha)).map((fecha) => fecha.getTime()));

function sinCorregir(persona: Persona) {
  const desde = detenidoDesde(persona);
  if (!Number.isFinite(desde)) return null;
  const dias = Math.floor((Date.now() - desde) / UN_DIA);
  return { texto: dias <= 0 ? "Desde hoy" : dias === 1 ? "Hace 1 día" : `Hace ${dias} días`, apremia: dias >= DIAS_QUE_APREMIAN };
}

const momento = (fecha: Date | null) => (fecha ? ` el ${momentoCorto(fecha)}` : "");

function situacion(persona: Persona): string {
  const subido = persona.documentos.map(({ creadoEn }) => creadoEn).sort((a, b) => b.getTime() - a.getTime())[0];
  switch (persona.consecuencia) {
    case "sin_documentos":
      return "Sin contrato ni papeles cargados.";
    case "en_revision":
      return subido ? `Documentos subidos el ${momentoCorto(subido)}.` : "Documentos en revisión.";
    case "por_aprobar":
      return "Contrato y papeles en regla.";
    case "rechazado":
      return `Ingreso rechazado${momento(persona.ingresoDecididoEn)}.`;
    default:
      return `Ingreso aprobado${momento(persona.ingresoDecididoEn)}.`;
  }
}

/** La única acción de la fila: la que acerca a esa persona a entrar. */
function accionDe(persona: Persona): { nombre: string; href: string } {
  const carpeta = `/legajo/${persona.id}`;
  if (persona.consecuencia === "sin_documentos") {
    return { nombre: "Cargar documentos", href: `/contratista/cargar?asignacion=${persona.id}` };
  }
  if (persona.consecuencia === "no_entra" || persona.consecuencia === "falta") {
    const borrador = persona.hallazgos.find(({ arregloDocumentoId }) => arregloDocumentoId)?.arregloDocumentoId;
    return borrador ? { nombre: "Ver el anexo listo", href: `${carpeta}?doc=${borrador}` } : { nombre: "Ver qué corregir", href: carpeta };
  }
  return { nombre: "Abrir su carpeta", href: carpeta };
}

const REJILLA_URGENTE = "@3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1.9fr)_6rem_10.5rem]";

function Fila({ persona }: { persona: Persona }) {
  const urgente = esUrgente(persona.consecuencia);
  const faltas = faltasDe(persona);
  const tiempo = urgente ? sinCorregir(persona) : null;
  const accion = accionDe(persona);
  return (
    <li className={cx("grid items-start gap-x-5 gap-y-2 border-b border-borde py-3.5 last:border-b-0", urgente ? REJILLA_URGENTE : REJILLA)}>
      <Link href={`/legajo/${persona.id}`} className="group flex min-h-10 min-w-0 items-center gap-3">
        <Iniciales nombre={persona.trabajador.nombre} />
        <span className="min-w-0">
          <span className="block truncate font-medium group-hover:text-primario">{persona.trabajador.nombre}</span>
          <span className="block truncate text-13 text-texto-tenue">
            {persona.funcion ? conMayuscula(persona.funcion) : "Función sin leer"}
          </span>
        </span>
      </Link>

      <div className="min-w-0 text-15 @3xl:pt-0.5">
        {urgente && faltas.length > 0 ? (
          <ul className="space-y-2">
            {faltas.slice(0, TOPE_DE_FALTAS).map((falta) => (
              <li key={falta.regla} className="grid items-start gap-x-3 gap-y-1 @5xl:grid-cols-[9.5rem_minmax(0,1fr)]">
                <span>
                  <span
                    className={cx(
                      "inline-flex h-6 items-center rounded-full px-2.5 text-13 font-medium whitespace-nowrap",
                      falta.impide ? "bg-mal-suave" : "bg-ojo-suave",
                    )}
                  >
                    {nombreDeRegla(falta.regla)}
                  </span>
                </span>
                <span className="line-clamp-2 @5xl:pt-px" title={falta.completa}>
                  {falta.corta}
                </span>
              </li>
            ))}
            {faltas.length > TOPE_DE_FALTAS && (
              <li className="text-13 text-texto-suave">
                Y {cuantos(faltas.length - TOPE_DE_FALTAS, "punto más", "puntos más")} en su carpeta.
              </li>
            )}
          </ul>
        ) : (
          <p className="line-clamp-2 text-texto-suave">{urgente ? persona.veredictoRazon : situacion(persona)}</p>
        )}
      </div>

      {urgente && (
        <p className={cx("text-15 tabular-nums @3xl:pt-2", tiempo?.apremia ? "font-medium text-mal" : "text-texto-suave")}>
          {tiempo && (
            <>
              <span className="font-normal text-texto-suave @3xl:hidden">Sin corregir: </span>
              {tiempo.texto}
            </>
          )}
        </p>
      )}

      <Link
        href={accion.href}
        className={cx(boton(persona.consecuencia === "no_entra" ? "peligro" : "secundario"), "w-full @3xl:w-auto")}
      >
        {accion.nombre}
      </Link>
    </li>
  );
}

/** La gente del contratista: primero y más fuerte los que no pueden entrar, después el resto. */
export function MiGente({ gente, ver }: { gente: Persona[]; ver: unknown }) {
  const cuenta = contarPor(gente);
  const conGente = ORDEN.contratista.filter((consecuencia) => cuenta(consecuencia) > 0);
  const activa = esConsecuencia(ver) && conGente.includes(ver) ? ver : null;
  const visibles = activa ? [activa] : conGente;

  return (
    <>
      <nav aria-label="Filtrar a los trabajadores" className="mt-5">
        <ul className="flex flex-wrap gap-3">
          {conGente.map((consecuencia) => {
            const elegida = consecuencia === activa;
            const urgente = esUrgente(consecuencia) ? URGENTE[consecuencia] : null;
            return (
              <li key={consecuencia} className="min-w-36 flex-1 basis-40">
                <Link
                  href={elegida ? BASE : `${BASE}?ver=${consecuencia}`}
                  scroll={false}
                  aria-current={elegida ? "true" : undefined}
                  className={cx(
                    "block rounded-bloque border px-4 py-3 transition-colors duration-150",
                    urgente ? cx(urgente.caja, urgente.banda) : "border-borde bg-superficie hover:border-borde-fuerte",
                    elegida && "outline-2 outline-offset-2 outline-primario",
                  )}
                >
                  <span className={cx("block text-28 font-medium tabular-nums", urgente?.tinta)}>{cuenta(consecuencia)}</span>
                  <span className="flex items-center gap-2 text-15 text-texto-suave">
                    <span aria-hidden className={cx("size-2 shrink-0 rounded-full", CONSECUENCIA[consecuencia].punto)} />
                    {CONSECUENCIA[consecuencia].titulo}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {activa && (
          <p className="mt-3">
            <Link href={BASE} scroll={false} className={cx(enlace, "inline-flex min-h-10 items-center text-15")}>
              Ver a los {gente.length} trabajadores
            </Link>
          </p>
        )}
      </nav>

      <div className="mt-4 grid gap-4">
        {visibles.map((consecuencia) => {
          const urgente = esUrgente(consecuencia) ? URGENTE[consecuencia] : null;
          const personas = gente
            .filter((persona) => persona.consecuencia === consecuencia)
            .sort((a, b) => (urgente ? detenidoDesde(a) - detenidoDesde(b) : 0));
          const id = `grupo-${consecuencia}`;
          const Icono = urgente?.icono;
          return (
            <section
              key={consecuencia}
              aria-labelledby={id}
              className={cx("@container overflow-hidden rounded-bloque border bg-superficie", urgente ? urgente.caja : "border-borde")}
            >
              {urgente && Icono ? (
                <header className={cx("flex items-center gap-3.5 border-b px-5 py-3.5", urgente.banda)}>
                  <Icono aria-hidden className={cx("size-6 shrink-0", urgente.tinta)} strokeWidth={1.75} />
                  <div className="min-w-0">
                    <h2 id={id} className="text-19 font-medium">
                      {urgente.titulo(personas.length)}
                    </h2>
                    <p className="text-15 text-texto-suave">{urgente.detalle}</p>
                  </div>
                </header>
              ) : (
                <header className="px-5 pt-4 pb-1">
                  <h2 id={id} className="flex items-center gap-2.5 text-16 font-medium">
                    <span aria-hidden className={cx("size-2 shrink-0 rounded-full", CONSECUENCIA[consecuencia].punto)} />
                    {CONSECUENCIA[consecuencia].titulo}
                    <span className="text-13 font-normal text-texto-tenue tabular-nums">{personas.length}</span>
                  </h2>
                  <p className="mt-0.5 text-15 text-texto-suave">{QUE_TOCA[consecuencia as Exclude<Consecuencia, Urgente>]}</p>
                </header>
              )}
              <div className="px-5 pb-1">
                {urgente && (
                  <div className={cx("hidden gap-x-5 border-b border-borde pt-3 pb-2 text-13 text-texto-tenue @3xl:grid", REJILLA_URGENTE)}>
                    <span>Trabajador</span>
                    <span>Qué falta</span>
                    <span>Sin corregir</span>
                  </div>
                )}
                <ul>
                  {personas.map((persona) => (
                    <Fila key={persona.id} persona={persona} />
                  ))}
                </ul>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
