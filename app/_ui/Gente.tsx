import Link from "next/link";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { estaEnRevision } from "@/lib/revision";
import type { Color } from "@/lib/semaforo";
import type { Rol } from "@/prisma/generated/enums";
import { Luz } from "@/app/obras/Semaforo";
import { Barra } from "./Barra";
import { consecuenciaDe, type Consecuencia } from "./consecuencia";
import { boton, cx, enlace } from "./estilos";
import { conMayuscula, cuantos, fechaCorta, momentoCorto } from "./formato";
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
            documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, select: { id: true, nombre: true, creadoEn: true } },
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
        obraId: true,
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
  semaforo,
  className,
}: Pick<Cargado, "contratos" | "gente" | "avisos"> & {
  rol: Rol;
  /** La luz de cada contrato marco: con ella la lista va del peor al mejor y dice qué resolver. */
  semaforo?: Map<string, { color: Color; motivo: string; href?: string }>;
  className?: string;
}) {
  const esContratista = rol === "contratista";
  const variasObras = new Set(contratos.map(({ obra }) => obra.id)).size > 1;
  const ORDEN: Record<Color, number> = { rojo: 0, amarillo: 1, verde: 2 };
  const enOrden = semaforo
    ? contratos.toSorted((a, b) => ORDEN[semaforo.get(a.id)?.color ?? "verde"] - ORDEN[semaforo.get(b.id)?.color ?? "verde"])
    : contratos;
  return (
    <div className={className}>
      <div role="table" aria-label={esContratista ? "Por obra" : "Por contratista"}>
        {enOrden.map((contrato) => {
          const luz = semaforo?.get(contrato.id);
          const suya = gente.filter(({ contratoMarcoId }) => contratoMarcoId === contrato.id);
          const cuenta = contarPor(suya);
          const sinEntrar = cuenta("no_entra") + cuenta("falta");
          const enviados = avisos.filter(({ paraEmpresaId, obraId }) => paraEmpresaId === contrato.contratistaId && obraId === contrato.obraId).length;
          const confirmadas = contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn;
          const leyendo = contrato.documentos[0] && !contrato.documentos[0].leidoEn;
          return (
            <div key={contrato.id} role="row" className={cx(CONTRATOS, "items-start gap-y-2.5 border-b border-borde py-4 last:border-b-0")}>
              <div role="cell" className="min-w-0">
                {luz && (
                  <div className="mb-1.5">
                    <Luz color={luz.color} />
                  </div>
                )}
                <p className="font-medium">
                  {esContratista ? contrato.obra.nombre : contrato.contratista.razonSocial}
                  {!esContratista && variasObras && <span className="font-normal text-texto-suave">, {contrato.obra.nombre}</span>}
                </p>
                <p className="text-13 text-texto-tenue">
                  {contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía"}
                  {contrato.fechaInicio
                    ? `, del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                    : ", plazo sin leer todavía"}
                </p>
              </div>
              <div role="cell" className="min-w-0">
                {luz && luz.color !== "verde" && <p className="mb-1.5 font-medium text-pretty">{luz.motivo}</p>}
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
                {contrato.documentos.length === 0 ? (
                  <Estado punto="bg-ojo">Falta el contrato marco</Estado>
                ) : leyendo ? (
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
                {luz?.href && luz.color !== "verde" && (
                  <Link className={boton(luz.color === "rojo" ? "principal" : "secundario", "chico")} href={luz.href}>
                    Resolver
                  </Link>
                )}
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
    </div>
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
