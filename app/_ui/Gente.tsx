import Link from "next/link";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { estaEnRevision } from "@/lib/revision";
import type { Rol } from "@/prisma/generated/enums";
import { Barra } from "./Barra";
import { CONSECUENCIA, consecuenciaDe, esConsecuencia, ORDEN, type Consecuencia } from "./consecuencia";
import { boton, cx, enlace } from "./estilos";
import { conMayuscula, cuantos, fechaCorta, juntar, momentoCorto, nombreDeRegla } from "./formato";
import { Pildoras } from "./Pildoras";
import { Estado } from "./Veredicto";

/**
 * Los contratos marco y los trabajadores que alcanza a ver quien mira, cada uno con lo que
 * le falta y lo que el agente ya dejó hecho. Es la misma consulta para la constructora y
 * para el contratista: lo único que cambia es el alcance.
 */
export async function cargarGente(ver: Alcance) {
  const [contratos, avisos] = await Promise.all([
    db.contratoMarco.findMany({
      where: ver.contratosMarco,
      orderBy: { creadoEn: "asc" },
      include: {
        obra: true,
        contratista: true,
        // El último contrato marco subido: mientras no esté leído, el agente lo tiene en revisión.
        documentos: {
          where: { AND: [ver.documentos, { tipo: "contrato_marco", asignacionId: null }] },
          orderBy: { creadoEn: "desc" },
          take: 1,
          select: { leidoEn: true },
        },
        asignaciones: {
          where: ver.asignaciones,
          orderBy: { creadaEn: "asc" },
          include: {
            trabajador: true,
            documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, select: { creadoEn: true } },
            hallazgos: { where: { AND: [ver.hallazgos, { estado: "abierto" }] }, orderBy: { creadoEn: "asc" } },
            avisos: { where: ver.avisos, orderBy: { creadoEn: "desc" }, take: 1, select: { creadoEn: true } },
          },
        },
      },
    }),
    db.aviso.findMany({
      where: ver.avisos,
      orderBy: { creadoEn: "desc" },
      take: 60,
      select: {
        id: true,
        asunto: true,
        texto: true,
        creadoEn: true,
        leidoEn: true,
        paraEmpresaId: true,
        asignacionId: true,
        asignacion: { select: { trabajador: { select: { nombre: true } } } },
      },
    }),
  ]);

  const gente = contratos.flatMap(({ asignaciones, ...contrato }) =>
    asignaciones.map((asignacion) => {
      const enRevision = estaEnRevision(asignacion);
      return {
        ...asignacion,
        enRevision,
        consecuencia: consecuenciaDe({ ...asignacion, enRevision }),
        contratista: contrato.contratista.razonSocial,
        obra: contrato.obra.nombre,
      };
    }),
  );
  return { contratos, gente, avisos };
}

type Cargado = Awaited<ReturnType<typeof cargarGente>>;
export type Persona = Cargado["gente"][number];

export const contarPor = (gente: Persona[]) => (consecuencia: Consecuencia) =>
  gente.filter((persona) => persona.consecuencia === consecuencia).length;

/** Los hallazgos de una misma regla se leen como una sola falta. */
function faltasDe(hallazgos: Persona["hallazgos"]) {
  const porRegla = new Map<string, string[]>();
  for (const { regla, descripcion } of hallazgos) porRegla.set(regla, [...(porRegla.get(regla) ?? []), descripcion]);
  return [...porRegla].map(([regla, descripciones]) => ({ regla, descripcion: juntar(descripciones) }));
}

// En teléfono un enlace de texto dentro de una fila se toca con el dedo: necesita alto.
const tocable = "@max-3xl:inline-flex @max-3xl:min-h-10 @max-3xl:items-center";

const REJILLA = "grid gap-x-6 @3xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.8fr)_minmax(0,1.25fr)]";
const TOPE_DE_FALTAS = 3;

function QueFalta({ persona }: { persona: Persona }) {
  const faltas = faltasDe(persona.hallazgos);
  if (faltas.length === 0) {
    return <p className="line-clamp-3">{persona.veredictoRazon}</p>;
  }
  return (
    <ul className="space-y-1.5">
      {faltas.slice(0, TOPE_DE_FALTAS).map((falta) => (
        <li key={falta.regla} className="line-clamp-3" title={falta.descripcion}>
          <span className="font-medium">{nombreDeRegla(falta.regla)}.</span> {falta.descripcion}
        </li>
      ))}
      {faltas.length > TOPE_DE_FALTAS && (
        <li className="text-13 text-texto-suave">
          Y {cuantos(faltas.length - TOPE_DE_FALTAS, "punto más", "puntos más")} en su legajo.
        </li>
      )}
    </ul>
  );
}

function Arreglo({ persona, rol }: { persona: Persona; rol: Rol }) {
  // Un arreglo por tipo: los papeles que hay que pedir se nombran juntos, el anexo aparte.
  const porTipo = new Map<string, Set<string>>();
  for (const { arregloTipo, arregloResumen } of persona.hallazgos) {
    if (arregloResumen) porTipo.set(arregloTipo ?? "", (porTipo.get(arregloTipo ?? "") ?? new Set()).add(arregloResumen));
  }
  const arreglos = [...porTipo.values()].map((resumenes) => juntar([...resumenes]));
  const borrador = persona.hallazgos.find(({ arregloDocumentoId }) => arregloDocumentoId)?.arregloDocumentoId;
  const aviso = persona.avisos[0];
  if (arreglos.length === 0 && !aviso) return null;
  return (
    <>
      {arreglos.map((arreglo) => (
        <p key={arreglo} className="mt-1 line-clamp-3 text-texto-suave first:mt-0" title={arreglo}>
          {arreglo}
        </p>
      ))}
      {borrador && (
        <p className="mt-1 text-13">
          <Link href={`/legajo/${persona.id}?doc=${borrador}`} className={cx(enlace, tocable, "relative z-10")}>
            Ver el borrador que redactó el agente
          </Link>
        </p>
      )}
      {aviso && (
        <p className="mt-1 text-13 text-texto-tenue">
          {rol === "contratista" ? "El agente te avisó" : "El agente avisó al contratista"} el {momentoCorto(aviso.creadoEn)}.
        </p>
      )}
    </>
  );
}

function Fila({ persona, rol }: { persona: Persona; rol: Rol }) {
  const { consecuencia } = persona;
  const conFaltas = consecuencia === "no_entra" || consecuencia === "falta";
  const esContratista = rol === "contratista";
  const funcion = persona.funcion ? conMayuscula(persona.funcion) : null;
  const subido = persona.documentos.map(({ creadoEn }) => creadoEn).sort((a, b) => b.getTime() - a.getTime())[0];

  return (
    <div
      role="row"
      className={cx(
        REJILLA,
        "relative -mx-3 items-start gap-y-2 rounded-fila border-b border-borde px-3 py-3.5 transition-colors duration-150 last:border-b-0 hover:bg-realce",
      )}
    >
      <div role="cell" className="min-w-0">
        <Link href={`/legajo/${persona.id}`} className="font-medium after:absolute after:inset-0 after:rounded-fila">
          {persona.trabajador.nombre}
        </Link>
        <p className="line-clamp-1 text-13 text-texto-tenue" title={funcion ?? undefined}>
          {esContratista ? (funcion ?? "Función sin leer") : [persona.contratista, funcion?.toLowerCase()].filter(Boolean).join(", ")}
        </p>
      </div>

      <div role="cell" className="min-w-0">
        {conFaltas ? (
          <>
            <p className="text-13 text-texto-tenue @3xl:hidden">Qué falta</p>
            <QueFalta persona={persona} />
          </>
        ) : (
          <p className="line-clamp-2 text-texto-suave">
            {consecuencia === "por_aprobar" && persona.veredictoRazon}
            {consecuencia === "en_revision" && subido && `Documentos subidos el ${momentoCorto(subido)}.`}
            {consecuencia === "sin_documentos" && "Sin contrato ni papeles cargados."}
            {consecuencia === "en_obra" &&
              `Ingreso aprobado${persona.ingresoDecididoEn ? ` el ${momentoCorto(persona.ingresoDecididoEn)}` : ""}.`}
            {consecuencia === "rechazado" &&
              `Ingreso rechazado${persona.ingresoDecididoEn ? ` el ${momentoCorto(persona.ingresoDecididoEn)}` : ""}.`}
          </p>
        )}
      </div>

      <div role="cell" className="min-w-0">
        {conFaltas && (
          <>
            <p className="text-13 text-texto-tenue @3xl:hidden">El arreglo</p>
            <Arreglo persona={persona} rol={rol} />
          </>
        )}
        {consecuencia === "por_aprobar" && rol === "administrativo_obra" && (
          <p className="font-medium text-primario">Revisar y aprobar</p>
        )}
        {esContratista && (
          <p className="relative z-10 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-13 first:mt-0 @max-3xl:gap-x-6">
            <Link className={cx(enlace, tocable)} href={`/contratista/cargar?asignacion=${persona.id}`}>
              Agregar documentos
            </Link>
            <a className={cx(enlace, tocable)} href={`/t/${persona.trabajador.enlace}`}>
              Abrir su carpeta
            </a>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * La lista de trabajadores, agrupada por lo que su estado significa para entrar a la obra.
 * Cada grupo dice qué sigue y a quién le toca; cada fila, qué falta y qué arreglo hay.
 */
export function Gente({
  gente,
  rol,
  base,
  ver,
  className,
}: {
  gente: Persona[];
  rol: Rol;
  /** La dirección de la pantalla, para armar los filtros. */
  base: string;
  ver: unknown;
  className?: string;
}) {
  const cuenta = contarPor(gente);
  const conGente = ORDEN[rol].filter((consecuencia) => cuenta(consecuencia) > 0);
  const activa = esConsecuencia(ver) && conGente.includes(ver) ? ver : "todos";
  const visibles = activa === "todos" ? conGente : [activa];

  return (
    <div className={className}>
      <Pildoras
        rotulo="Filtrar a los trabajadores"
        activa={activa}
        opciones={[
          { clave: "todos", href: base, nombre: "Todos", cuenta: gente.length },
          ...conGente.map((consecuencia) => ({
            clave: consecuencia,
            href: `${base}?ver=${consecuencia}`,
            nombre: CONSECUENCIA[consecuencia].titulo,
            cuenta: cuenta(consecuencia),
          })),
        ]}
      />

      <div className="mt-6 space-y-9">
        {visibles.map((consecuencia) => {
          const { titulo, punto, sigue } = CONSECUENCIA[consecuencia];
          const personas = gente.filter((persona) => persona.consecuencia === consecuencia);
          const conFaltas = consecuencia === "no_entra" || consecuencia === "falta";
          const id = `grupo-${consecuencia}`;
          return (
            <section key={consecuencia} aria-labelledby={id}>
              <h2 id={id} className="flex items-baseline gap-2.5 text-19 font-medium">
                <Estado punto={punto} className="gap-2.5">
                  {titulo}
                </Estado>
                <span className="text-15 font-normal text-texto-tenue tabular-nums">{personas.length}</span>
              </h2>
              <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">{sigue(rol, personas.length > 1)}</p>

              <div className="mt-3" role="table" aria-labelledby={id}>
                {conFaltas && (
                  <div role="row" className={cx(REJILLA, "hidden border-b border-borde pb-2 text-13 text-texto-tenue @3xl:grid")}>
                    <span role="columnheader">Trabajador</span>
                    <span role="columnheader">Qué falta</span>
                    <span role="columnheader">El arreglo</span>
                  </div>
                )}
                <div className={cx(!conFaltas && "border-t border-borde")}>
                  {personas.map((persona) => (
                    <Fila key={persona.id} persona={persona} rol={rol} />
                  ))}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// La última columna tiene ancho fijo: cada fila es su propia rejilla y con «auto» las barras no quedarían alineadas.
const CONTRATOS = "grid gap-x-8 @3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_13rem]";

/**
 * Cómo va cada contratista (o cada obra, para el contratista): su gente en una barra, sus
 * reglas y cuántas veces le ha escrito el agente.
 */
export function Contratos({
  contratos,
  gente,
  avisos,
  rol,
  className,
}: Pick<Cargado, "contratos" | "gente" | "avisos"> & { rol: Rol; className?: string }) {
  const esContratista = rol === "contratista";
  return (
    <section aria-labelledby="contratos" className={className}>
      <h2 id="contratos" className="text-19 font-medium">
        {esContratista ? "Por obra" : "Por contratista"}
      </h2>
      <p className="mt-0.5 max-w-[72ch] text-15 text-texto-suave">
        Cada contrato marco fija las reglas con que el agente revisa a su gente: obra, faena, plazo y condiciones.
      </p>
      <div className="mt-3 border-t border-borde" role="table" aria-labelledby="contratos">
        {contratos.map((contrato) => {
          const suya = gente.filter(({ contratoMarcoId }) => contratoMarcoId === contrato.id);
          const cuenta = contarPor(suya);
          const sinEntrar = cuenta("no_entra") + cuenta("falta");
          const enviados = avisos.filter(({ paraEmpresaId }) => paraEmpresaId === contrato.contratistaId).length;
          const confirmadas = contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn;
          const leyendo = contrato.documentos[0] && !contrato.documentos[0].leidoEn;
          return (
            <div key={contrato.id} role="row" className={cx(CONTRATOS, "items-start gap-y-2.5 border-b border-borde py-4 last:border-b-0")}>
              <div role="cell" className="min-w-0">
                <p className="font-medium">{esContratista ? contrato.obra.nombre : contrato.contratista.razonSocial}</p>
                <p className="text-13 text-texto-tenue">
                  {contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía"}
                  {contrato.fechaInicio
                    ? `, del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                    : ", plazo sin leer todavía"}
                </p>
              </div>
              <div role="cell" className="min-w-0">
                {suya.length > 0 && <Barra cuenta={cuenta} className="mb-2 h-2 max-w-md" />}
                <p className="text-15 text-texto-suave">
                {suya.length === 0
                  ? esContratista
                    ? "Todavía no cargas trabajadores."
                    : "Todavía no carga trabajadores."
                  : `${cuantos(suya.length, "trabajador", "trabajadores")}: ${
                      cuenta("en_obra") === 0 ? "ninguno puede" : cuantos(cuenta("en_obra"), "puede", "pueden")
                    } entrar${
                      sinEntrar > 0 ? ` y ${cuantos(sinEntrar, "tiene", "tienen")} algo por corregir` : ""
                    }.`}
                {!esContratista && enviados > 0 && ` El agente le ha enviado ${cuantos(enviados, "aviso", "avisos")}.`}
              </p>
              </div>
              <p role="cell">
                {leyendo ? (
                  <Estado punto="border-[1.5px] border-texto-tenue border-r-transparent" className="text-texto-suave">
                    El agente lo está leyendo
                  </Estado>
                ) : confirmadas ? (
                  <Estado punto="bg-bien" className="text-texto-suave">
                    Reglas confirmadas
                  </Estado>
                ) : (
                  <Estado punto="bg-ojo">Reglas sin confirmar</Estado>
                )}
              </p>
              <div role="cell" className="flex flex-wrap gap-2 @3xl:justify-self-end">
                {contrato.documentos.length > 0 && (
                  <Link className={boton("secundario", "chico")} href={`/contrato-marco/${contrato.id}`}>
                    {confirmadas || leyendo ? "Ver las reglas" : "Revisar y confirmar"}
                  </Link>
                )}
                {rol === "administrador_obra" && contrato.documentos.length === 0 && (
                  <Link className={boton("secundario", "chico")} href={`/administrador/contrato-marco/${contrato.id}`}>
                    Subir contrato marco
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Lo que el agente le escribió al contratista: qué encontró y qué tiene que hacer. */
export function AvisosDelAgente({ avisos, className }: { avisos: Cargado["avisos"]; className?: string }) {
  const ultimos = avisos.slice(0, 3);
  if (ultimos.length === 0) return null;
  return (
    <section aria-labelledby="avisos-del-agente" className={className}>
      <div className="rounded-bloque bg-hundido px-4 py-3.5">
        <h2 id="avisos-del-agente" className="text-15 font-medium">
          {avisos.length === 1 ? "El agente te escribió un aviso" : `El agente te escribió ${avisos.length} avisos`}
        </h2>
        <ul className="mt-1.5">
          {ultimos.map((aviso) => (
            <li key={aviso.id} className="border-b border-borde py-1 last:border-b-0">
              <details className="group">
                <summary className="flex min-h-10 cursor-pointer list-none flex-wrap items-baseline gap-x-4 gap-y-0.5 rounded-fila py-1.5 [&::-webkit-details-marker]:hidden">
                  <span className="text-13 text-texto-tenue tabular-nums">{momentoCorto(aviso.creadoEn)}</span>
                  <span className="min-w-0 flex-1">{aviso.asunto}</span>
                  <span className={cx(enlace, "text-13 group-open:hidden")}>Leer</span>
                  <span className={cx(enlace, "hidden text-13 group-open:inline")}>Cerrar</span>
                </summary>
                <div className="max-w-[72ch] pb-3">
                  <p className="whitespace-pre-line text-texto-suave">{aviso.texto}</p>
                  {aviso.asignacionId && (
                    <p className="mt-2">
                      <Link href={`/legajo/${aviso.asignacionId}`} className={enlace}>
                        Abrir el legajo{aviso.asignacion ? ` de ${aviso.asignacion.trabajador.nombre}` : ""}
                      </Link>
                    </p>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
