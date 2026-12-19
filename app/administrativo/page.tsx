import Link from "next/link";
import { cx } from "@/app/_ui/estilos";
import { conMayuscula, NOMBRE_DE_INGRESO, rutConPuntos } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Cifras, Encabezado, enumerar, Resumen, Vacio } from "@/app/_ui/Pagina";
import { Pildoras } from "@/app/_ui/Pildoras";
import { Veredicto } from "@/app/_ui/Veredicto";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import { estaEnRevision } from "@/lib/revision";

// En el orden en que el administrativo los necesita: primero lo que espera su decisión.
const GRUPOS = [
  { clave: "por_aprobar", nombre: "Por aprobar", vacio: "No hay ingresos esperando tu decisión." },
  { clave: "observados", nombre: "Con observaciones", vacio: "Ningún legajo tiene observaciones." },
  { clave: "en_revision", nombre: "En revisión", vacio: "El agente no tiene documentos por leer." },
  { clave: "decididos", nombre: "Ya decididos", vacio: "Todavía no decides ningún ingreso." },
  { clave: "sin_documentos", nombre: "Sin documentos", vacio: "Todos tienen su legajo cargado." },
] as const;
type Grupo = (typeof GRUPOS)[number]["clave"];

const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const COLUMNAS = "grid gap-x-6 @3xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_9rem_minmax(0,1.8fr)]";

export default async function Bandeja({ searchParams }: PageProps<"/administrativo">) {
  const sesion = await exigirUsuario("administrativo_obra");
  const ver = alcance(sesion.quien);
  const [{ ver: pedido }, asignaciones] = await Promise.all([
    searchParams,
    db.asignacion.findMany({
      where: ver.asignaciones,
      orderBy: { creadaEn: "asc" },
      include: {
        trabajador: true,
        contratoMarco: { include: { contratista: true, obra: true } },
        documentos: { where: { AND: [ver.documentos, { origen: "subido" }] }, select: { creadoEn: true } },
      },
    }),
  ]);

  const grupoDe = (asignacion: (typeof asignaciones)[number]): Grupo => {
    if (asignacion.documentos.length === 0) return "sin_documentos";
    if (estaEnRevision(asignacion)) return "en_revision";
    if (asignacion.ingreso !== "pendiente") return "decididos";
    return asignacion.veredicto === "apto" ? "por_aprobar" : "observados";
  };
  const filas = asignaciones.map((asignacion) => ({ ...asignacion, grupo: grupoDe(asignacion) }));
  const en = (grupo: Grupo) => filas.filter((fila) => fila.grupo === grupo);
  const nombres = (grupo: Grupo) => en(grupo).map(({ trabajador }) => trabajador.nombre);

  const activa = GRUPOS.find(({ clave }) => clave === pedido)?.clave ?? "todos";
  const orden = GRUPOS.map(({ clave }) => clave) as Grupo[];
  const visibles =
    activa === "todos"
      ? [...filas].sort((a, b) => orden.indexOf(a.grupo) - orden.indexOf(b.grupo))
      : en(activa);

  const porAprobar = en("por_aprobar");
  const observados = en("observados");
  const noAptos = observados.filter(({ veredicto }) => veredicto === "no_apto");
  const aprobados = en("decididos").filter(({ ingreso }) => ingreso === "aprobado");
  const obras = [...new Set(filas.map(({ contratoMarco }) => contratoMarco.obra.nombre))];
  const contratistas = new Set(filas.map(({ contratoMarco }) => contratoMarco.contratistaId));

  // Primero lo que requiere atención; lo que está bien se calla.
  const frases = [
    porAprobar.length > 0 &&
      `${enumerar(nombres("por_aprobar"))} ${porAprobar.length === 1 ? "está apto y espera" : "están aptos y esperan"} tu aprobación para entrar.`,
    noAptos.length > 0 &&
      `${enumerar(noAptos.map(({ trabajador }) => trabajador.nombre))} no ${noAptos.length === 1 ? "puede" : "pueden"} entrar con los documentos de hoy.`,
    observados.length - noAptos.length > 0 &&
      `${cuantos(observados.length - noAptos.length, "legajo observado espera", "legajos observados esperan")} una corrección del contratista.`,
    en("en_revision").length > 0 &&
      `El agente está leyendo los documentos de ${enumerar(nombres("en_revision"))}.`,
  ].filter((frase): frase is string => Boolean(frase));

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="Ingresos"
        estado={
          filas.length === 0
            ? "Todavía no hay trabajadores cargados en tu obra."
            : `${cuantos(filas.length, "trabajador", "trabajadores")} de ${cuantos(contratistas.size, "contratista", "contratistas")} en ${enumerar(obras)}. Cada uno llega con el veredicto ya puesto.`
        }
      />

      {filas.length === 0 ? (
        <div className="mt-7">
          <Vacio>Aquí llega cada trabajador que carga un contratista, con el veredicto del agente y su razón.</Vacio>
        </div>
      ) : (
        <>
          <Resumen frases={frases} className="mt-7" />
          <Cifras
            className="mt-7"
            cifras={[
              { rotulo: "Por aprobar", valor: porAprobar.length },
              {
                rotulo: "Con observaciones",
                valor: observados.length,
                detalle: noAptos.length > 0 ? cuantos(noAptos.length, "no apto", "no aptos") : undefined,
              },
              { rotulo: "En revisión", valor: en("en_revision").length },
              {
                rotulo: "Ingresos aprobados",
                valor: aprobados.length,
                detalle:
                  en("decididos").length > aprobados.length
                    ? cuantos(en("decididos").length - aprobados.length, "rechazado", "rechazados")
                    : undefined,
              },
            ]}
          />

          <div className="mt-7">
            <Pildoras
              rotulo="Filtrar los ingresos"
              activa={activa}
              opciones={[
                { clave: "todos", href: "/administrativo", nombre: "Todos", cuenta: filas.length },
                ...GRUPOS.filter(({ clave }) => clave === "por_aprobar" || en(clave).length > 0).map((grupo) => ({
                  clave: grupo.clave,
                  href: `/administrativo?ver=${grupo.clave}`,
                  nombre: grupo.nombre,
                  cuenta: en(grupo.clave).length,
                })),
              ]}
            />
          </div>

          {visibles.length === 0 ? (
            <p className="mt-6 text-15 text-texto-suave">{GRUPOS.find(({ clave }) => clave === activa)?.vacio}</p>
          ) : (
            <div className="mt-3" role="table" aria-label="Ingresos">
              <div role="row" className={cx(COLUMNAS, "hidden border-b border-borde pb-2 text-13 text-texto-tenue @3xl:grid")}>
                <span role="columnheader">Trabajador</span>
                <span role="columnheader">Contratista</span>
                <span role="columnheader">Veredicto</span>
                <span role="columnheader">Motivo</span>
              </div>
              {visibles.map((fila) => {
                const sinVeredicto = fila.grupo === "en_revision" || fila.grupo === "sin_documentos";
                return (
                  <Link
                    key={fila.id}
                    role="row"
                    href={`/legajo/${fila.id}`}
                    className={cx(
                      COLUMNAS,
                      "-mx-3 items-start gap-y-1 rounded-fila border-b border-borde px-3 py-3 transition-colors duration-150 last:border-b-0 hover:bg-realce focus-visible:-outline-offset-2",
                    )}
                  >
                    <span role="cell">
                      <span className="block font-medium">{fila.trabajador.nombre}</span>
                      <span className="block text-13 text-texto-tenue tabular-nums">{rutConPuntos(fila.trabajador.rut)}</span>
                    </span>
                    <span role="cell" className="text-texto-suave">
                      {fila.contratoMarco.contratista.razonSocial}
                    </span>
                    <span role="cell">
                      <Veredicto estado={fila.veredicto} enRevision={fila.grupo === "en_revision"} />
                      {fila.grupo === "decididos" && (
                        <span className="block text-13 text-texto-suave">Ingreso {NOMBRE_DE_INGRESO[fila.ingreso].toLowerCase()}</span>
                      )}
                    </span>
                    <span role="cell" className="line-clamp-2 text-texto-suave">
                      {sinVeredicto
                        ? fila.grupo === "sin_documentos"
                          ? "El contratista todavía no carga su legajo."
                          : fila.funcion
                            ? conMayuscula(fila.funcion)
                            : "Documentos recién subidos."
                        : fila.veredictoRazon}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </Marco>
  );
}
