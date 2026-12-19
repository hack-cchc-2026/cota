import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { boton, cx } from "@/app/_ui/estilos";
import { conMayuscula, cuantos, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Resumen, Vacio, Vistas } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Estado, Veredicto } from "@/app/_ui/Veredicto";
import { expedienteDeObra, type EstadoDePapel, type Fila } from "@/lib/expediente";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { Meses } from "./Meses";

// Lo que está al día se calla; lo que falta se ve hueco, porque el papel no está.
const ESTADO: Record<EstadoDePapel, { nombre: string; punto: string; suave?: boolean }> = {
  al_dia: { nombre: "Al día", punto: "bg-bien", suave: true },
  falta: { nombre: "Falta", punto: "border-[1.5px] border-mal" },
  sin_firma: { nombre: "Sin firma", punto: "bg-mal" },
  con_observacion: { nombre: "Con observación", punto: "bg-ojo" },
  en_revision: { nombre: "En revisión", punto: "border-[1.5px] border-texto-tenue border-r-transparent", suave: true },
};

const FILTROS = [
  { clave: "pendientes", nombre: "Con pendientes", pasa: (fila: Fila) => fila.pendientes > 0 },
  { clave: "al_dia", nombre: "Al día", pasa: (fila: Fila) => fila.pendientes === 0 },
] as const;

const REJILLA = "grid gap-x-5 @4xl:grid-cols-[minmax(0,1.5fr)_7.5rem_repeat(var(--columnas),minmax(0,1fr))]";

export default async function ExpedienteDeObra({ params, searchParams }: PageProps<"/expediente/[id]">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra");
  const { id } = await params;
  const { ver } = await searchParams;
  const expediente = await expedienteDeObra(alcance(sesion.quien), id);
  if (!expediente) notFound();
  const { obra, columnas, grupos, resumen } = expediente;

  const filtro = FILTROS.find(({ clave }) => clave === ver);
  const todas = grupos.flatMap(({ filas }) => filas);
  const celdas = todas.flatMap((fila) => Object.values(fila.celdas));
  const celdasEn = (estado: EstadoDePapel) => celdas.filter((celda) => celda.estado === estado).length;
  const incompletos = todas.filter((fila) =>
    Object.values(fila.celdas).some(({ estado }) => estado === "falta" || estado === "sin_firma"),
  );
  const masAtrasada = columnas
    .map((columna) => ({ ...columna, cuenta: resumen.pendientesPorColumna[columna.clave] ?? 0 }))
    .sort((a, b) => b.cuenta - a.cuenta)[0];

  const frases = [
    incompletos.length > 0 &&
      `A ${enumerar(incompletos.map(({ trabajador }) => trabajador.nombre))} ${incompletos.length === 1 ? "le" : "les"} falta al menos un documento o una firma.`,
    masAtrasada &&
      masAtrasada.cuenta > 1 &&
      `«${masAtrasada.nombre}» es lo más atrasado: pendiente en ${masAtrasada.cuenta} de ${cuantos(resumen.trabajadores, "trabajador", "trabajadores")}.`,
    celdasEn("con_observacion") > 0 &&
      `${cuantos(celdasEn("con_observacion"), "documento tiene", "documentos tienen")} una observación abierta del agente.`,
    celdasEn("en_revision") > 0 &&
      `${cuantos(celdasEn("en_revision"), "documento espera", "documentos esperan")} la revisión del agente.`,
  ].filter((frase): frase is string => Boolean(frase));

  const estilo = { "--columnas": columnas.length } as CSSProperties;

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo={obra.nombre}
        estado={
          resumen.trabajadores === 0
            ? "Todavía no hay trabajadores cargados en esta obra."
            : resumen.conPendientes === 0
              ? `${cuantos(resumen.trabajadores, "trabajador tiene", "trabajadores tienen")} todos sus documentos al día.`
              : `${resumen.alDia} de ${cuantos(resumen.trabajadores, "trabajador tiene", "trabajadores tienen")} sus documentos al día. Cada estado abre su documento en el legajo.`
        }
      >
        <Vistas activa="documento" />
        <Link href="/vencimientos" className={boton("secundario")}>
          Lo que vence
        </Link>
        {resumen.trabajadores > 0 && (
          <a href={`/expediente/${obra.id}/informe`} className={boton("secundario")}>
            Descargar el informe
          </a>
        )}
        {resumen.trabajadores > 0 && (
          <Link href={`/fiscalizacion/${obra.id}`} className={boton("secundario")}>
            Preparar para fiscalización
          </Link>
        )}
      </Encabezado>

      {resumen.trabajadores === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí aparece cada trabajador con los documentos que se le piden: cuáles están al día y cuáles faltan.</Vacio>
        </div>
      ) : (
        <>
          <Resumen frases={frases} className="mt-7" />
          <div className="mt-7">
            <Pildoras
              rotulo="Filtrar el expediente"
              activa={filtro?.clave ?? "todos"}
              opciones={[
                { clave: "todos", href: `/expediente/${obra.id}`, nombre: "Todos", cuenta: todas.length },
                ...FILTROS.map(({ clave, nombre, pasa }) => ({
                  clave,
                  href: `/expediente/${obra.id}?ver=${clave}`,
                  nombre,
                  cuenta: todas.filter(pasa).length,
                })),
              ]}
            />
          </div>

          <div className="mt-8 space-y-10">
            {grupos.map((grupo) => {
              const filas = filtro ? grupo.filas.filter(filtro.pasa) : grupo.filas;
              const titulo = `grupo-${grupo.contratoMarcoId}`;
              return (
                <section key={grupo.contratoMarcoId} aria-labelledby={titulo}>
                  <h2 id={titulo} className="text-19 font-medium">
                    {grupo.contratista}
                  </h2>
                  <p className="mt-0.5 text-15 text-texto-suave">
                    {grupo.faena ? conMayuscula(grupo.faena) : "Faena sin leer todavía"}.{" "}
                    {grupo.resumen.trabajadores === 0
                      ? "Todavía no carga trabajadores."
                      : `${grupo.resumen.alDia} de ${grupo.resumen.trabajadores} al día.`}
                  </p>

                  {filas.length === 0 ? (
                    grupo.filas.length > 0 && (
                      <p className="mt-4 border-t border-borde pt-4 text-15 text-texto-suave">
                        Ningún trabajador de este contratista está en «{filtro?.nombre}».
                      </p>
                    )
                  ) : (
                    <div className="mt-4" role="table" aria-labelledby={titulo} style={estilo}>
                      <div role="row" className={cx(REJILLA, "hidden border-b border-borde pb-2 text-13 text-texto-tenue @4xl:grid")}>
                        <span role="columnheader">Trabajador</span>
                        <span role="columnheader">Veredicto</span>
                        {columnas.map(({ clave, nombre }) => (
                          <span key={clave} role="columnheader" className="text-pretty">
                            {nombre}
                          </span>
                        ))}
                      </div>
                      {filas.map((fila) => (
                        <div key={fila.asignacionId} role="row" className={cx(REJILLA, "items-start gap-y-2 border-b border-borde py-3.5 last:border-b-0")}>
                          <div role="cell" className="min-w-0">
                            <Link href={`/legajo/${fila.asignacionId}`} className="font-medium hover:underline hover:underline-offset-3">
                              {fila.trabajador.nombre}
                            </Link>
                            <p className="line-clamp-2 text-13 text-texto-tenue tabular-nums" title={fila.funcion ?? undefined}>
                              {rutConPuntos(fila.trabajador.rut)}
                              {fila.funcion && `, ${fila.funcion}`}
                            </p>
                            {fila.otros.length > 0 && (
                              <p className="mt-1 text-13 text-texto-suave">
                                Además tiene {cuantos(fila.otros.length, "documento más", "documentos más")} en su carpeta.
                              </p>
                            )}
                          </div>
                          <div role="cell" className="@max-4xl:mb-1">
                            <Veredicto estado={fila.veredicto} enRevision={fila.enRevision} />
                          </div>
                          {columnas.map(({ clave, nombre }) => {
                            const celda = fila.celdas[clave]!;
                            const estado = ESTADO[celda.estado];
                            const marca = (
                              <Estado punto={estado.punto} className={estado.suave ? "text-texto-suave" : undefined}>
                                {estado.nombre}
                              </Estado>
                            );
                            return (
                              <div key={clave} role="cell" className="flex items-baseline justify-between gap-4 @4xl:block">
                                <span className="text-texto-suave @4xl:hidden">{nombre}</span>
                                <div className="min-w-0 text-right @4xl:text-left">
                                  {celda.documentoId ? (
                                    <Link
                                      href={`/legajo/${fila.asignacionId}?doc=${celda.documentoId}`}
                                      className={cx(
                                        "inline-flex min-h-6 underline-offset-4 hover:underline hover:decoration-texto",
                                        // Lo que está al día no pide ser abierto; lo pendiente sí.
                                        !estado.suave && "underline decoration-borde-fuerte",
                                      )}
                                    >
                                      {marca}
                                    </Link>
                                  ) : (
                                    marca
                                  )}
                                  {celda.detalle && (
                                    <p className="mt-0.5 line-clamp-3 text-13 text-texto-suave @max-4xl:hidden">{celda.detalle}</p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          <Meses meses={expediente.meses} className="mt-12" />
        </>
      )}
    </Marco>
  );
}
