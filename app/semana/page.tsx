import { CalendarRange } from "lucide-react";
import { boton, cx } from "@/app/_ui/estilos";
import { cuantos, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Cifras, Encabezado, Vacio, type Cifra } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { comparar, NumerosDeLaSemana } from "@/lib/semana";
import { exigirUsuario } from "@/lib/sesion";
import { pedirResumen } from "./acciones";

const FALLAS: Record<string, string> = {
  no_existe: "No se pudo pedir el resumen: la obra no existe o no está a su cargo.",
  en_curso: "El agente ya está escribiendo un resumen de esta obra. Espere un par de minutos.",
};

const fecha = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", timeZone: "America/Santiago" });

/** «3 más que la semana anterior», «igual que la semana anterior». */
function contra(diferencia: number | undefined): string | undefined {
  if (diferencia === undefined) return undefined;
  if (diferencia === 0) return "Igual que la semana anterior";
  return `${Math.abs(diferencia)} ${diferencia > 0 ? "más" : "menos"} que la semana anterior`;
}

/**
 * Lo que el agente rinde de su semana. La constructora ve el resumen de toda la obra; el
 * contratista, el de su gente. Solo se leen resúmenes dirigidos a la empresa de quien mira y de
 * obras que puede ver.
 */
export default async function LaSemana({ searchParams }: PageProps<"/semana">) {
  const sesion = await exigirUsuario("administrador_obra", "administrativo_obra", "contratista");
  const { quien } = sesion;
  const consulta = await searchParams;
  const obras = await db.obra.findMany({ where: alcance(quien).obras, orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });
  const resumenes = await Promise.all(
    obras.map(async (obra) => ({
      obra,
      resumen: await db.resumenSemanal.findFirst({
        where: { obraId: obra.id, paraEmpresaId: quien.empresaId },
        orderBy: { creadoEn: "desc" },
      }),
    })),
  );
  const puedePedir = puede(quien, "pedir_resumen_semanal");
  const falla = typeof consulta.falla === "string" ? FALLAS[consulta.falla] : undefined;
  const esContratista = quien.rol === "contratista";

  return (
    <Marco sesion={sesion}>
      <Encabezado
        titulo="La semana del agente"
        estado={`Cada viernes en la tarde el agente le rinde cuentas de lo que hizo en la semana${esContratista ? " con su gente" : ""}: qué revisó, qué cerró y qué no pudo resolver solo. Los números los cuenta la plataforma; el agente solo los redacta.`}
      >
        {puedePedir &&
          obras.map((obra) => (
            <form key={obra.id} action={pedirResumen.bind(null, obra.id)}>
              <button type="submit" className={boton("secundario")}>
                {obras.length === 1 ? "Pedir el resumen ahora" : `Pedir el resumen de ${obra.nombre}`}
              </button>
            </form>
          ))}
      </Encabezado>

      {consulta.pedido === "1" && !falla && (
        <Aviso tono="bien" className="mt-6">
          El agente está escribiendo el resumen de la semana. Tarda un par de minutos: aparece aquí y también llega a sus avisos.
        </Aviso>
      )}
      {falla && (
        <Aviso tono="mal" className="mt-6">
          {falla}
        </Aviso>
      )}

      <div className="mt-8 grid gap-6">
        {resumenes.map(({ obra, resumen }) => {
          if (!resumen) {
            return (
              <Vacio key={obra.id}>
                Todavía no hay un resumen de la semana de {obra.nombre}. Sale solo el viernes en la tarde, y también puede pedirlo ahora.
              </Vacio>
            );
          }
          const numeros = NumerosDeLaSemana.parse(resumen.numeros);
          const anterior = NumerosDeLaSemana.safeParse(resumen.anterior).data ?? null;
          const cambio = comparar(numeros, anterior);
          const veredictos = numeros.veredictos.apto + numeros.veredictos.observado + numeros.veredictos.no_apto;
          const cifras: Cifra[] = [
            { rotulo: "Documentos revisados", valor: numeros.documentosRevisados, detalle: contra(cambio?.documentosRevisados) },
            {
              rotulo: "Veredictos",
              valor: veredictos,
              detalle: `${numeros.veredictos.apto} apto, ${numeros.veredictos.observado} observado, ${numeros.veredictos.no_apto} no apto`,
            },
            { rotulo: "Casos cerrados", valor: numeros.casosCerrados, detalle: `${cuantos(numeros.casosAbiertos, "abierto", "abiertos")} en la semana` },
            { rotulo: "Escalados", valor: numeros.escalados, detalle: contra(cambio?.escalados) },
            {
              rotulo: "Propuestas decididas",
              valor: numeros.propuestasAprobadas + numeros.propuestasRechazadas,
              detalle: `${numeros.propuestasAprobadas} aprobada${numeros.propuestasAprobadas === 1 ? "" : "s"}, ${numeros.propuestasRechazadas} rechazada${numeros.propuestasRechazadas === 1 ? "" : "s"}`,
            },
            { rotulo: "Criterios nuevos", valor: numeros.criteriosNuevos, detalle: "Aprendidos de sus correcciones" },
          ];
          const pendientes = numeros.sinRespuesta.toSorted((a, b) => b.dias - a.dias);
          const nadaPegado = numeros.sinRespuesta.length === 0 && numeros.enOtrasManos.length === 0;
          return (
            <Tarjeta
              key={obra.id}
              id={`semana-${obra.id}`}
              titulo={obra.nombre}
              icono={CalendarRange}
              detalle={`Del ${fecha.format(resumen.desde)} al ${fecha.format(resumen.hasta)}. Escrito ${momentoCorto(resumen.creadoEn)}.`}
            >
              <Cifras cifras={cifras} />

              <div className="mt-6 max-w-[72ch]">
                <p className="text-19 font-medium text-pretty">{resumen.destacado}</p>
                <p className="mt-2 text-16 text-pretty whitespace-pre-line">{resumen.texto}</p>
              </div>

              <Aviso tono={nadaPegado ? "bien" : "ojo"} className="mt-5">
                {resumen.lineaHonesta}
              </Aviso>

              {pendientes.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-15 font-medium">Esperan respuesta</h3>
                  <ul className="mt-1 border-t border-borde">
                    {pendientes.map((p) => (
                      <li key={p.titulo} className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-borde py-2.5 last:border-b-0">
                        <span className="text-pretty">{p.titulo}</span>
                        <span className={cx("text-13 tabular-nums", p.dias >= 3 ? "text-mal" : "text-texto-suave")}>
                          {p.quien === "usted" ? "Espera su respuesta" : `Espera a ${p.quien}`}
                          {p.dias === 0 ? " desde hoy" : ` hace ${cuantos(p.dias, "día", "días")}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="mt-5 mb-3 text-13 text-texto-tenue">
                {resumen.redactadoPor === "modelo"
                  ? "Lo redactó el agente con estos números. La plataforma revisó que no aparezca ninguna cifra que no esté en ellos."
                  : "El texto del agente traía una cifra que no calzaba con los números, así que este lo escribió la plataforma con los mismos datos."}
              </p>
            </Tarjeta>
          );
        })}
      </div>
    </Marco>
  );
}
