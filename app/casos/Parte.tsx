import { Sunrise } from "lucide-react";
import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { fechaCorta, momentoCorto } from "@/app/_ui/formato";
import { propuestaEnUnaLinea } from "@/app/_ui/mediacion";
import { ordenDelDia, porQueVaPrimero, resumenDelParte } from "@/app/_ui/parte";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { casosDe } from "@/lib/casos";
import { db } from "@/lib/db";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { pedirParte } from "./acciones";
import { aTarjeta } from "./tarjeta";

const A_LA_VISTA = 5;
const PUNTO = { mal: "bg-mal", ojo: "bg-ojo", bien: "bg-bien" } as const;
const FILA = "flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-borde py-3 last:border-b-0";
const BARRA = "relative overflow-hidden before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primario";

/**
 * El parte de la mañana al comienzo del inicio, en la voz del agente: cuántas cosas hay hoy,
 * cuáles ya se resolvieron y cuáles esperan a quien mira. Se arma con los casos de este momento,
 * no con el aviso de la mañana, para que la frase y la lista digan siempre lo mismo.
 */
export async function ParteDeLaManana({ quien, className }: { quien: Quien; className?: string }) {
  const ver = alcance(quien);
  const esConstructora = !(quien.tipo === "usuario" && quien.rol === "contratista");
  const hoy = fechaEnChile();
  const [abiertos, cerrados, ultimo, obras] = await Promise.all([
    casosDe(quien),
    casosDe(quien, { cerrados: true }),
    // El aviso con el parte completo solo le llega a la constructora.
    db.aviso.findFirst({
      where: { AND: [ver.avisos, { clave: { endsWith: ":parte" } }] },
      orderBy: { creadoEn: "desc" },
      select: { creadoEn: true },
    }),
    // El servidor vuelve a comprobar este permiso al pedir el parte.
    puede(quien, "pedir_parte") ? db.obra.findMany({ where: ver.obras, select: { id: true } }) : [],
  ]);
  const resueltos = cerrados.filter((caso) => caso.cerradoEn && fechaEnChile(caso.cerradoEn) === hoy);
  if (abiertos.length === 0 && resueltos.length === 0 && obras.length === 0) return null;

  const casos = await Promise.all(abiertos.map((caso) => aTarjeta(caso)));
  const tuyos = abiertos.filter((_, i) => casos[i].propuesta?.decide);
  const ajenos = abiertos.filter((caso, i) => !casos[i].propuesta?.decide && caso.estado === "esperando_aprobacion");
  const escalados = abiertos.filter((caso, i) => !casos[i].propuesta?.decide && caso.estado === "escalado");
  const contratistas = [...new Set(ajenos.map(({ contratista }) => contratista))];
  const nombresDeObra = [...new Set([...abiertos, ...resueltos].map(({ obra }) => obra))];
  const frase = resumenDelParte({
    resueltas: resueltos.length,
    tuyas: tuyos.length,
    conDocumento: tuyos.length > 0 && tuyos.every(({ propuesta }) => propuesta?.documentoId),
    deOtraParte: ajenos.length,
    laOtraParte: !esConstructora ? "la constructora" : contratistas.length === 1 && contratistas[0] ? contratistas[0] : "los contratistas",
    escaladas: escalados.length,
    enMarcha: abiertos.length - tuyos.length - ajenos.length - escalados.length,
    obra: nombresDeObra.length === 1 ? nombresDeObra[0] : null,
    esConstructora,
  });
  const hayParteDeHoy = ultimo !== null && fechaEnChile(ultimo.creadoEn) === hoy;
  // El orden y la razón los deja el agente con el parte de cada mañana.
  const ordenados = await db.caso.findMany({
    where: { AND: [ver.casos, { id: { in: abiertos.map(({ id }) => id) } }] },
    select: { id: true, orden: true, porQueAhora: true },
  });
  const delAgente = new Map(ordenados.map((caso) => [caso.id, caso]));
  const delDia = ordenDelDia(
    abiertos.map((caso, i) => ({
      caso: casos[i]!,
      orden: delAgente.get(caso.id)?.orden ?? null,
      porQueAhora: delAgente.get(caso.id)?.porQueAhora ?? null,
      plazo: caso.plazo,
      escalado: caso.estado === "escalado",
      decide: Boolean(casos[i]!.propuesta?.decide),
    })),
  );
  // El plazo es de este año o del que viene: el día y el mes bastan.
  const razon = delDia[0] ? porQueVaPrimero(delDia[0], delDia.length, (plazo) => fechaCorta(plazo).replace(/ \d{4}$/, "")) : null;

  return (
    <Tarjeta
      id="parte"
      titulo="Parte de la mañana"
      icono={Sunrise}
      className={cx(BARRA, className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pb-2">
        <div className="min-w-0 flex-1 basis-80">
          <p className="max-w-[72ch] text-16 font-medium text-pretty">
            {frase ||
              (hayParteDeHoy
                ? "En el parte de hoy no viene nada que necesite atención."
                : "Todavía no hay parte de hoy. Sale solo cada mañana, y también puedes pedirlo ahora.")}
          </p>
          {ultimo && (
            <p className="mt-1 text-13 text-texto-suave">
              Último parte: {momentoCorto(ultimo.creadoEn)}.{" "}
              <Link href="/alertas" className={enlace}>
                Leerlo completo
              </Link>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {obras.length === 1 && (
            <form action={pedirParte.bind(null, obras[0].id)}>
              <button type="submit" className={boton("secundario", "chico")}>
                Pedir el parte ahora
              </button>
            </form>
          )}
          {abiertos.length > 0 && (
            <Link href="/casos" className={boton("fantasma", "chico")}>
              Ver todos los casos
            </Link>
          )}
        </div>
      </div>

      {(casos.length > 0 || resueltos.length > 0) && (
        <ul className="mt-1 border-t border-borde">
          {delDia.slice(0, A_LA_VISTA).map(({ caso, porQueAhora }, lugar) => (
            <li key={caso.id} className={FILA}>
              <span aria-hidden className={cx("mt-[0.5em] size-2 shrink-0 self-start rounded-full", PUNTO[caso.tono])} />
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-medium text-pretty">{caso.titulo}</p>
                {porQueAhora ? (
                  <p className="text-13 text-pretty">{porQueAhora}</p>
                ) : (
                  lugar === 0 &&
                  razon && (
                    <p className="text-13 text-pretty">
                      {razon} <span className="text-texto-suave">{caso.consecuencia}</span>
                    </p>
                  )
                )}
                <p className="text-13 text-texto-suave">
                  {caso.propuesta ? propuestaEnUnaLinea(caso.propuesta.texto) : (caso.pasos.at(-1)?.texto ?? caso.consecuencia)}
                  {caso.propuesta && !caso.propuesta.decide && caso.propuesta.laDecide && ` La decide ${caso.propuesta.laDecide}.`}
                </p>
              </div>
              <Link
                href={`/casos?caso=${caso.id}`}
                className={cx(boton(caso.propuesta?.decide ? "principal" : "secundario"), "ml-6 w-44 @2xl:ml-0")}
              >
                {caso.propuesta?.decide ? "Revisar y decidir" : "Ver el caso"}
              </Link>
            </li>
          ))}
          {resueltos.slice(0, A_LA_VISTA).map((caso) => (
            <li key={caso.id} className={FILA}>
              <span aria-hidden className="mt-[0.5em] size-2 shrink-0 self-start rounded-full bg-bien" />
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-texto-suave text-pretty">{caso.titulo}</p>
                <p className="text-13 text-texto-suave">
                  {/* El cierre puede ser una frase o una clave interna («meta», «se_resolvio»): la clave no se muestra. */}
                  Resuelto hoy. {caso.cierre?.includes(" ") ? caso.cierre : (caso.pasos.at(-1)?.texto ?? "")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Tarjeta>
  );
}
