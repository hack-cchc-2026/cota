import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { CONSECUENCIA, esConsecuencia, ORDEN, type Consecuencia } from "@/app/_ui/consecuencia";
import { boton, cx } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, haceDias, juntar, momentoCorto, nombreDeRegla } from "@/app/_ui/formato";
import { contarPor, type Persona } from "@/app/_ui/Gente";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Iniciales, Pildora } from "@/app/_ui/Tarjeta";
import type { Rol } from "@/prisma/generated/enums";

const BASE = "/trabajadores";
const REJILLA = "@4xl:grid-cols-[minmax(0,1.2fr)_9.5rem_minmax(0,2fr)_10rem]";
const TOPE_DE_FALTAS = 3;

// Lo que detiene a alguien va marcado en el borde de su fila: rojo si no puede entrar,
// ámbar si le falta algo. El resto de las filas no lleva marca.
const MARCA: Partial<Record<Consecuencia, string>> = {
  no_entra: "before:bg-mal",
  falta: "before:bg-ojo",
};
// Para quien aprueba ingresos, lo que espera su decisión también va marcado.
const POR_DECIDIR = "before:bg-primario";

// Lo que no espera nada de quien mira va plegado al final, con su cuenta: los que ya entran y, para
// la constructora, los que el contratista todavía no carga.
const EN_PAZ: Record<Rol, Consecuencia[]> = {
  administrador_obra: ["sin_documentos", "en_obra"],
  administrativo_obra: ["sin_documentos", "en_obra"],
  contratista: ["en_obra"],
  portero: [],
};

/** Una falta por regla: su nombre a la vista y lo que falla al tocarla. */
function faltasDe({ hallazgos }: Persona) {
  const porRegla = new Map<string, string[]>();
  for (const { regla, descripcion } of hallazgos) porRegla.set(regla, [...(porRegla.get(regla) ?? []), descripcion]);
  return [...porRegla].map(([regla, descripciones]) => ({ regla, completa: juntar(descripciones) }));
}

/** Desde cuándo está detenido: el veredicto o el primer aviso que se tenga, lo más antiguo. */
const detenidoDesde = ({ veredictoEn, avisos }: Persona) =>
  Math.min(...[veredictoEn, avisos[0]?.creadoEn].filter((fecha): fecha is Date => Boolean(fecha)).map((fecha) => fecha.getTime()));

function haceCuanto(persona: Persona): string | null {
  const desde = detenidoDesde(persona);
  return Number.isFinite(desde) ? haceDias(desde) : null;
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
function accionDe(persona: Persona, rol: Rol): { nombre: string; href: string } {
  const carpeta = `/legajo/${persona.id}`;
  if (rol !== "contratista") {
    if (persona.consecuencia === "por_aprobar") {
      return { nombre: rol === "administrativo_obra" ? "Revisar y aprobar" : "Ver su legajo", href: carpeta };
    }
    const detenido = persona.consecuencia === "no_entra" || persona.consecuencia === "falta";
    return { nombre: detenido ? "Ver qué falla" : "Abrir su legajo", href: carpeta };
  }
  if (persona.consecuencia === "sin_documentos") {
    return { nombre: "Cargar documentos", href: `/contratista/cargar?asignacion=${persona.id}` };
  }
  if (persona.consecuencia === "no_entra" || persona.consecuencia === "falta") {
    const borrador = persona.hallazgos.find(({ arregloDocumentoId }) => arregloDocumentoId)?.arregloDocumentoId;
    return borrador ? { nombre: "Ver el anexo listo", href: `${carpeta}?doc=${borrador}` } : { nombre: "Ver qué corregir", href: carpeta };
  }
  return { nombre: "Abrir su carpeta", href: carpeta };
}

function Fila({ persona, rol }: { persona: Persona; rol: Rol }) {
  const { consecuencia } = persona;
  const esContratista = rol === "contratista";
  const detenido = consecuencia === "no_entra" || consecuencia === "falta";
  const teToca = esContratista ? detenido || consecuencia === "sin_documentos" : rol === "administrativo_obra" && consecuencia === "por_aprobar";
  const faltas = detenido ? faltasDe(persona) : [];
  const tiempo = detenido ? haceCuanto(persona) : null;
  const accion = accionDe(persona, rol);
  const funcion = persona.funcion ? conMayuscula(persona.funcion) : "Función sin leer";
  const aviso = persona.avisos[0];
  return (
    <li
      className={cx(
        "relative grid items-start gap-x-5 gap-y-2.5 border-b border-borde px-5 py-3.5 last:border-b-0",
        "before:absolute before:inset-y-0 before:left-0 before:w-[3px]",
        MARCA[consecuencia] ?? (teToca && !esContratista ? POR_DECIDIR : undefined),
        REJILLA,
      )}
    >
      <Link href={`/legajo/${persona.id}`} className="group flex min-h-10 min-w-0 items-center gap-3">
        <Iniciales nombre={persona.trabajador.nombre} />
        <span className="min-w-0">
          <span className="block truncate font-medium group-hover:text-primario">{persona.trabajador.nombre}</span>
          <span className="block truncate text-13 text-texto-tenue">
            {esContratista ? funcion : `${persona.contratista}, ${funcion.toLowerCase()}`}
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
              <li key={falta.regla}>
                <details className="group/falta">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-medium hover:text-primario max-md:min-h-11 [&::-webkit-details-marker]:hidden">
                    {nombreDeRegla(falta.regla)}
                    <ChevronDown aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/falta:rotate-180" />
                  </summary>
                  <p className="mt-1 max-w-[60ch] text-texto-suave">{falta.completa}</p>
                </details>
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
        {!esContratista && detenido && (
          <p className="mt-0.5 text-13 text-texto-tenue">
            {aviso ? `Avisado el ${momentoCorto(aviso.creadoEn)}.` : "Le toca al contratista."}
          </p>
        )}
      </div>

      <Link
        href={accion.href}
        className={cx(
          boton(teToca ? "secundario" : "fantasma"),
          // Lo que le toca a quien mira ocupa todo el ancho; lo demás es un enlace discreto al borde.
          teToca ? "w-full @4xl:w-auto" : "-ml-4 justify-self-start @4xl:ml-0 @4xl:justify-self-auto",
        )}
      >
        {accion.nombre}
      </Link>
    </li>
  );
}

/** Los trabajadores en una sola lista: arriba lo que le toca a quien mira, lo más antiguo primero. */
export function Lista({ gente, rol, ver }: { gente: Persona[]; rol: Rol; ver: unknown }) {
  const cuenta = contarPor(gente);
  const conGente = ORDEN[rol].filter((consecuencia) => cuenta(consecuencia) > 0);
  const activa = esConsecuencia(ver) && conGente.includes(ver) ? ver : "todos";
  const orden = (persona: Persona) => conGente.indexOf(persona.consecuencia);
  const visibles = gente
    .filter((persona) => activa === "todos" || persona.consecuencia === activa)
    .sort((a, b) => orden(a) - orden(b) || detenidoDesde(a) - detenidoDesde(b) || 0);
  // Con un filtro puesto, o si no hay nada más que mostrar, la lista va entera.
  const enPaz = conGente.filter((consecuencia) => EN_PAZ[rol].includes(consecuencia));
  const plegadas = activa === "todos" && enPaz.length < conGente.length ? enPaz : [];
  const aLaVista = visibles.filter(({ consecuencia }) => !plegadas.includes(consecuencia));

  return (
    <>
      <div className="mt-5 w-fit max-w-full rounded-grande border border-borde bg-superficie px-1">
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
          {aLaVista.map((persona) => (
            <Fila key={persona.id} persona={persona} rol={rol} />
          ))}
        </ul>
        {plegadas.map((consecuencia) => (
          <details key={consecuencia} className="group/grupo border-t border-borde first:border-t-0">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3 hover:bg-hundido/60 [&::-webkit-details-marker]:hidden">
              <Pildora consecuencia={consecuencia} />
              <span className="min-w-0 flex-1 text-15 text-texto-suave">{cuantos(cuenta(consecuencia), "trabajador", "trabajadores")}</span>
              <span className="text-15 text-texto-suave group-open/grupo:hidden">Ver</span>
              <span className="hidden text-15 text-texto-suave group-open/grupo:inline">Ocultar</span>
              <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/grupo:rotate-180" />
            </summary>
            <ul className="border-t border-borde">
              {visibles
                .filter((persona) => persona.consecuencia === consecuencia)
                .map((persona) => (
                  <Fila key={persona.id} persona={persona} rol={rol} />
                ))}
            </ul>
          </details>
        ))}
      </section>
    </>
  );
}
