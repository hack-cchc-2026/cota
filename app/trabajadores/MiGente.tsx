import Link from "next/link";
import { CONSECUENCIA, esConsecuencia, ORDEN, type Consecuencia } from "@/app/_ui/consecuencia";
import { boton, cx } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, juntar, momentoCorto, nombreDeRegla, resumirFalta } from "@/app/_ui/formato";
import { contarPor, type Persona } from "@/app/_ui/Gente";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Iniciales, Pildora } from "@/app/_ui/Tarjeta";

const BASE = "/trabajadores";
const REJILLA = "@4xl:grid-cols-[minmax(0,1.2fr)_9.5rem_minmax(0,2fr)_10rem]";
const TOPE_DE_FALTAS = 3;
const UN_DIA = 86_400_000;

// Lo que detiene a alguien va marcado en el borde de su fila: rojo si no puede entrar,
// ámbar si le falta algo. El resto de las filas no lleva marca.
const MARCA: Partial<Record<Consecuencia, string>> = {
  no_entra: "before:bg-mal",
  falta: "before:bg-ojo",
};

/** Una falta por regla: su nombre y lo que falla en una frase. */
function faltasDe({ hallazgos, trabajador }: Persona) {
  const porRegla = new Map<string, string[]>();
  for (const { regla, descripcion } of hallazgos) porRegla.set(regla, [...(porRegla.get(regla) ?? []), descripcion]);
  return [...porRegla].map(([regla, descripciones]) => {
    const completa = juntar(descripciones);
    return { regla, completa, corta: resumirFalta(completa, trabajador.nombre) };
  });
}

/** Desde cuándo está detenido: el veredicto o el primer aviso que se tenga, lo más antiguo. */
const detenidoDesde = ({ veredictoEn, avisos }: Persona) =>
  Math.min(...[veredictoEn, avisos[0]?.creadoEn].filter((fecha): fecha is Date => Boolean(fecha)).map((fecha) => fecha.getTime()));

function haceCuanto(persona: Persona): string | null {
  const desde = detenidoDesde(persona);
  if (!Number.isFinite(desde)) return null;
  const dias = Math.floor((Date.now() - desde) / UN_DIA);
  return dias <= 0 ? "Desde hoy" : dias === 1 ? "Hace 1 día" : `Hace ${dias} días`;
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

function Fila({ persona }: { persona: Persona }) {
  const { consecuencia } = persona;
  const detenido = consecuencia === "no_entra" || consecuencia === "falta";
  const faltas = detenido ? faltasDe(persona) : [];
  const tiempo = detenido ? haceCuanto(persona) : null;
  const accion = accionDe(persona);
  return (
    <li
      className={cx(
        "relative grid items-start gap-x-5 gap-y-2.5 border-b border-borde px-5 py-3.5 last:border-b-0",
        "before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
        MARCA[consecuencia],
        REJILLA,
      )}
    >
      <Link href={`/legajo/${persona.id}`} className="group flex min-h-10 min-w-0 items-center gap-3">
        <Iniciales nombre={persona.trabajador.nombre} />
        <span className="min-w-0">
          <span className="block truncate font-medium group-hover:text-primario">{persona.trabajador.nombre}</span>
          <span className="block truncate text-13 text-texto-tenue">
            {persona.funcion ? conMayuscula(persona.funcion) : "Función sin leer"}
          </span>
        </span>
      </Link>

      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 @4xl:flex-col @4xl:items-start @4xl:pt-2">
        {consecuencia === "no_entra" ? (
          <span className="inline-flex h-6 items-center rounded-full bg-mal px-2.5 text-13 font-medium whitespace-nowrap text-white">
            No puede entrar
          </span>
        ) : (
          <Pildora consecuencia={consecuencia} />
        )}
        {tiempo && <span className="text-13 text-texto-tenue tabular-nums">{tiempo}</span>}
      </p>

      <div className="min-w-0 @4xl:pt-2">
        {faltas.length > 0 ? (
          <ul className="space-y-2.5">
            {faltas.slice(0, TOPE_DE_FALTAS).map((falta) => (
              <li key={falta.regla} title={falta.completa}>
                <span className="block font-medium">{nombreDeRegla(falta.regla)}</span>
                <span className="line-clamp-2 text-texto-suave">{falta.corta}</span>
              </li>
            ))}
            {faltas.length > TOPE_DE_FALTAS && (
              <li className="text-13 text-texto-suave">
                Y {cuantos(faltas.length - TOPE_DE_FALTAS, "punto más", "puntos más")} en su carpeta.
              </li>
            )}
          </ul>
        ) : (
          <p className="line-clamp-2 text-texto-suave">{detenido ? persona.veredictoRazon : situacion(persona)}</p>
        )}
      </div>

      <Link
        href={accion.href}
        className={cx(boton(detenido || consecuencia === "sin_documentos" ? "secundario" : "fantasma"), "w-full @4xl:w-auto")}
      >
        {accion.nombre}
      </Link>
    </li>
  );
}

/** La gente del contratista en una sola lista: arriba quien está detenido, lo más antiguo primero. */
export function MiGente({ gente, ver }: { gente: Persona[]; ver: unknown }) {
  const cuenta = contarPor(gente);
  const conGente = ORDEN.contratista.filter((consecuencia) => cuenta(consecuencia) > 0);
  const activa = esConsecuencia(ver) && conGente.includes(ver) ? ver : "todos";
  const orden = (persona: Persona) => conGente.indexOf(persona.consecuencia);
  const visibles = gente
    .filter((persona) => activa === "todos" || persona.consecuencia === activa)
    .sort((a, b) => orden(a) - orden(b) || detenidoDesde(a) - detenidoDesde(b) || 0);

  return (
    <>
      <div className="mt-5 w-fit max-w-full rounded-full border border-borde bg-superficie px-1">
        <Pildoras
          rotulo="Filtrar a los trabajadores"
          activa={activa}
          opciones={[
            { clave: "todos", href: BASE, nombre: "Todos", cuenta: gente.length },
            ...conGente.map((consecuencia) => ({
              clave: consecuencia,
              href: `${BASE}?ver=${consecuencia}`,
              nombre: CONSECUENCIA[consecuencia].titulo,
              cuenta: cuenta(consecuencia),
            })),
          ]}
        />
      </div>

      <section aria-label="Trabajadores" className="mt-4 overflow-hidden rounded-bloque border border-borde bg-superficie @container">
        <div className={cx("hidden gap-x-5 border-b border-borde px-5 py-2.5 text-13 text-texto-tenue @4xl:grid", REJILLA)}>
          <span>Trabajador</span>
          <span>Estado</span>
          <span>Qué falta</span>
        </div>
        <ul>
          {visibles.map((persona) => (
            <Fila key={persona.id} persona={persona} />
          ))}
        </ul>
      </section>
    </>
  );
}
