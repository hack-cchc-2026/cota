import Link from "next/link";
import { CONSECUENCIA, esConsecuencia, ORDEN, type Consecuencia } from "@/app/_ui/consecuencia";
import { boton, cx } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, juntar, momentoCorto, nombreDeRegla, resumirFalta } from "@/app/_ui/formato";
import { contarPor, type Persona } from "@/app/_ui/Gente";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Iniciales, Tarjeta } from "@/app/_ui/Tarjeta";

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

// Lo que se le dice al contratista de cada grupo: qué pasa y qué le toca hacer.
const QUE_TOCA: Record<Consecuencia, string> = {
  no_entra: "Tienen un problema que impide el ingreso. Te toca corregirlo.",
  falta: "No entran hasta que completes lo que falta.",
  sin_documentos: "Todavía no cargas su contrato ni sus papeles.",
  en_revision: "El agente está leyendo sus documentos. El resultado aparece aquí cuando termine.",
  por_aprobar: "Tienen todo en regla. Falta que la constructora apruebe el ingreso.",
  rechazado: "Una persona de la constructora rechazó el ingreso.",
  en_obra: "Tienen el ingreso aprobado.",
};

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
  const conFaltas = persona.consecuencia === "no_entra" || persona.consecuencia === "falta";
  const faltas = faltasDe(persona);
  const aviso = persona.avisos[0];
  const accion = accionDe(persona);
  return (
    <li className={cx("grid items-start gap-x-6 gap-y-2 border-b border-borde py-3 last:border-b-0", REJILLA)}>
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
        {conFaltas && faltas.length > 0 ? (
          <ul className="space-y-2">
            {faltas.slice(0, TOPE_DE_FALTAS).map((falta) => (
              <li key={falta.regla} className="grid items-start gap-x-3 gap-y-1 @xl:grid-cols-[9.5rem_minmax(0,1fr)]">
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
                <span className="line-clamp-2 @xl:pt-px" title={falta.completa}>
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
          <p className="line-clamp-2 text-texto-suave">{conFaltas ? persona.veredictoRazon : situacion(persona)}</p>
        )}
        {conFaltas && aviso && <p className="mt-1.5 text-13 text-texto-tenue">El agente te avisó el {momentoCorto(aviso.creadoEn)}.</p>}
      </div>

      <Link href={accion.href} className={cx(boton("secundario"), "w-full @3xl:w-auto")}>
        {accion.nombre}
      </Link>
    </li>
  );
}

/** La gente del contratista: un bloque por lo que le falta a cada grupo y una fila por persona. */
export function MiGente({ gente, ver }: { gente: Persona[]; ver: unknown }) {
  const cuenta = contarPor(gente);
  const conGente = ORDEN.contratista.filter((consecuencia) => cuenta(consecuencia) > 0);
  const activa = esConsecuencia(ver) && conGente.includes(ver) ? ver : "todos";
  const visibles = activa === "todos" ? conGente : [activa];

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

      <div className="mt-4 grid gap-4">
        {visibles.map((consecuencia) => {
          const personas = gente.filter((persona) => persona.consecuencia === consecuencia);
          const conFaltas = consecuencia === "no_entra" || consecuencia === "falta";
          return (
            <Tarjeta
              key={consecuencia}
              id={`grupo-${consecuencia}`}
              titulo={CONSECUENCIA[consecuencia].titulo}
              punto={CONSECUENCIA[consecuencia].punto}
              cuenta={personas.length}
              detalle={QUE_TOCA[consecuencia]}
            >
              <div className={cx("hidden gap-x-6 border-b border-borde pb-2 text-13 text-texto-tenue @3xl:grid", REJILLA)}>
                <span>Trabajador</span>
                <span>{conFaltas ? "Qué falta" : "Situación"}</span>
              </div>
              <ul>
                {personas.map((persona) => (
                  <Fila key={persona.id} persona={persona} />
                ))}
              </ul>
            </Tarjeta>
          );
        })}
      </div>
    </>
  );
}
