import Link from "next/link";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import type { Rol } from "@/prisma/generated/enums";
import { boton, cx, enlace } from "./estilos";
import { conMayuscula, fechaCorta, NOMBRE_DE_INGRESO, rutConPuntos } from "./formato";
import { Estado, Veredicto } from "./Veredicto";
import { estaEnRevision } from "@/lib/revision";

/**
 * Los contratos marco y los trabajadores que alcanza a ver quien mira. Es la misma consulta
 * para la constructora y para el contratista: lo único que cambia es el alcance.
 */
export async function cargarContratosYGente(ver: Alcance) {
  const contratos = await db.contratoMarco.findMany({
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
        },
      },
    },
  });
  return contratos.map((contrato) => ({
    ...contrato,
    asignaciones: contrato.asignaciones.map((asignacion) => ({
      ...asignacion,
      enRevision: estaEnRevision(asignacion),
    })),
  }));
}

export type ContratosConGente = Awaited<ReturnType<typeof cargarContratosYGente>>;

/** Las cuentas que usan el resumen y la franja de cifras de quien mira esta lista. */
export function contarGente(contratos: ContratosConGente) {
  const gente = contratos.flatMap((contrato) => contrato.asignaciones);
  const revisados = gente.filter((asignacion) => !asignacion.enRevision && asignacion.documentos.length > 0);
  const con = (estado: "apto" | "observado" | "no_apto") => revisados.filter(({ veredicto }) => veredicto === estado);
  return {
    gente,
    obras: [...new Set(contratos.map((contrato) => contrato.obra.nombre))],
    aptos: con("apto"),
    observados: con("observado"),
    noAptos: con("no_apto"),
    enRevision: gente.filter((asignacion) => asignacion.enRevision),
    sinDocumentos: gente.filter((asignacion) => !asignacion.enRevision && asignacion.documentos.length === 0),
    adentro: gente.filter(({ ingreso }) => ingreso === "aprobado"),
  };
}

const COLUMNAS = {
  constructora: "@3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_7.5rem]",
  contratista: "@3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)_7.5rem_10.5rem]",
};

export function ContratosYGente({ contratos, rol }: { contratos: ContratosConGente; rol: Rol }) {
  const esContratista = rol === "contratista";
  const columnas = cx("grid gap-x-6", esContratista ? COLUMNAS.contratista : COLUMNAS.constructora);

  return (
    <div className="space-y-10">
      {contratos.map((contrato) => {
        const confirmadas = contrato.reglasConfirmadasPorMandanteEn && contrato.reglasConfirmadasPorContratistaEn;
        const leyendo = contrato.documentos[0] && !contrato.documentos[0].leidoEn;
        return (
          <section key={contrato.id} aria-labelledby={`contrato-${contrato.id}`}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <h2 id={`contrato-${contrato.id}`} className="text-19 font-medium">
                  {esContratista ? contrato.obra.nombre : contrato.contratista.razonSocial}
                </h2>
                <p className="mt-0.5 text-15 text-texto-suave">
                  {contrato.faena ? conMayuscula(contrato.faena) : "Faena sin leer todavía"}
                  {!esContratista && ` en ${contrato.obra.nombre}`}
                  {contrato.fechaInicio
                    ? `, del ${fechaCorta(contrato.fechaInicio)} al ${fechaCorta(contrato.fechaTermino)}`
                    : ", plazo sin leer todavía"}
                </p>
                <p className="mt-1.5 text-15">
                  {leyendo ? (
                    <Estado punto="border-[1.5px] border-texto-tenue border-r-transparent" className="text-texto-suave">
                      El agente está leyendo el contrato marco
                    </Estado>
                  ) : confirmadas ? (
                    <Estado punto="bg-bien" className="text-texto-suave">
                      Reglas confirmadas por las dos partes
                    </Estado>
                  ) : (
                    <Estado punto="bg-ojo">Reglas sin confirmar</Estado>
                  )}
                </p>
              </div>
              {rol === "administrador_obra" && (
                <Link className={boton("secundario", "chico")} href={`/administrador/contrato-marco/${contrato.id}`}>
                  {contrato.documentos.length > 0 ? "Subir otro contrato marco" : "Subir contrato marco"}
                </Link>
              )}
            </div>

            {contrato.asignaciones.length === 0 ? (
              <p className="mt-4 border-t border-borde pt-4 text-15 text-texto-suave">
                {esContratista
                  ? "Todavía no cargas trabajadores en este contrato."
                  : "El contratista todavía no carga trabajadores en este contrato."}
              </p>
            ) : (
              <div className="mt-4" role="table" aria-labelledby={`contrato-${contrato.id}`}>
                <div role="row" className={cx(columnas, "hidden border-b border-borde pb-2 text-13 text-texto-tenue @3xl:grid")}>
                  <span role="columnheader">Trabajador</span>
                  <span role="columnheader">Función</span>
                  <span role="columnheader">Veredicto</span>
                  <span role="columnheader">Ingreso</span>
                  {esContratista && <span role="columnheader" className="sr-only">Acciones</span>}
                </div>
                {contrato.asignaciones.map(({ id, trabajador, documentos, enRevision, ...asignacion }) => {
                  const { funcion, veredicto, veredictoRazon, ingreso } = asignacion;
                  return (
                    <div
                      key={id}
                      role="row"
                      className={cx(
                        columnas,
                        "relative -mx-3 items-start gap-y-1 rounded-fila border-b border-borde px-3 py-3 transition-colors duration-150 last:border-b-0 hover:bg-realce",
                      )}
                    >
                      <div role="cell">
                        <Link href={`/legajo/${id}`} className="font-medium after:absolute after:inset-0 after:rounded-fila">
                          {trabajador.nombre}
                        </Link>
                        <p className="text-13 text-texto-tenue tabular-nums">{rutConPuntos(trabajador.rut)}</p>
                      </div>
                      <p role="cell" className="line-clamp-2 text-texto-suave" title={funcion ?? undefined}>
                        {funcion ? conMayuscula(funcion) : documentos.length > 0 ? "Sin leer todavía" : "Sin contrato cargado"}
                      </p>
                      <div role="cell">
                        <Veredicto estado={veredicto} enRevision={enRevision} />
                        {!enRevision && veredicto && veredicto !== "apto" && (
                          <p className="mt-0.5 line-clamp-2 text-13 text-texto-suave">{veredictoRazon}</p>
                        )}
                      </div>
                      <p role="cell" className="text-texto-suave">
                        <span className="text-texto-tenue @3xl:hidden">Ingreso: </span>
                        {!enRevision && (veredicto === "apto" || ingreso !== "pendiente")
                          ? NOMBRE_DE_INGRESO[ingreso]
                          : "Todavía no"}
                      </p>
                      {esContratista && (
                        <div role="cell" className="relative z-10 flex flex-wrap gap-x-4 gap-y-1 text-13 @3xl:flex-col @3xl:items-end">
                          <Link className={enlace} href={`/contratista/cargar?asignacion=${id}`}>
                            Agregar documentos
                          </Link>
                          <a className={enlace} href={`/t/${trabajador.enlace}`}>
                            Abrir su carpeta
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
