import { Bot, ListChecks } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, momentoCorto } from "@/app/_ui/formato";
import { Marco } from "@/app/_ui/Marco";
import { Aviso, Cifras, Encabezado } from "@/app/_ui/Pagina";
import { Tarjeta } from "@/app/_ui/Tarjeta";
import { db } from "@/lib/db";
import { avanceDe, claveDeCaso, metasDe, type Alternativa } from "@/lib/metas";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";
import { elegirAlternativa, retirarMeta, revisarMetaAhora } from "../acciones";
import { ESTADO_DE_META, ESTADO_DE_PERSONA, QUIEN_ENTREGA } from "../estado";

function alternativaEnPalabras(alternativa: Alternativa, fecha: string) {
  if (alternativa.tipo === "entrar_con_menos") return `Mantener el ${fechaLarga(fecha)} y que entren ${alternativa.cantidad}`;
  if (alternativa.tipo === "mover_fecha") return `Mover la entrada al ${fechaLarga(alternativa.fecha)}`;
  return `Reemplazar a ${alternativa.en} por ${alternativa.nombre}, que ya puede entrar`;
}

export default async function MetaDelContratista({ params, searchParams }: PageProps<"/contratista/metas/[id]">) {
  const sesion = await exigirUsuario("contratista");
  const { id } = await params;
  const { revision, falla } = await searchParams;
  const ver = alcance(sesion.quien);
  const [meta] = await metasDe(ver, { id });
  if (!meta) notFound();
  const hoy = fechaEnChile();
  const avance = await avanceDe(ver, meta, hoy);
  const casos = await db.caso.findMany({
    where: { AND: [ver.casos, { clave: { startsWith: `meta:${meta.id}:` } }] },
    select: { id: true, clave: true, estado: true },
  });
  const casoDe = new Map(casos.map((caso) => [caso.clave, caso]));
  const pendienteDeRevision = await db.evento.count({
    where: { tipo: "revision_de_meta", estado: { in: ["pendiente", "en_proceso"] }, datos: { path: ["metaId"], equals: meta.id } },
  });
  const activa = meta.estado === "activa";
  const estado = ESTADO_DE_META[activa ? avance.estado : (meta.estado as keyof typeof ESTADO_DE_META)] ?? ESTADO_DE_META.activa;
  const propuesta = JSON.stringify(meta.alternativaPropuesta);
  const principal = Math.max(0, avance.alternativas.findIndex((a) => JSON.stringify(a) === propuesta));
  const proximo = avance.personas.flatMap((p) => p.pendientes.filter((x) => x.entrega === "contratista" || x.entrega === "trabajador")).map((x) => x.plazo).filter((plazo) => plazo >= hoy).sort()[0];

  return (
    <Marco sesion={sesion}>
      <Encabezado
        volver={{ href: "/contratista/metas", nombre: "Metas" }}
        titulo={`${meta.cantidad} ${meta.cantidad === 1 ? "persona" : "personas"} el ${fechaLarga(meta.fecha)}`}
        estado={`${avance.listas} de ${meta.cantidad} listos para el ${fechaLarga(meta.fecha)}. ${conMayuscula(meta.faena)} en ${meta.marco.obra.nombre}.`}
      >
        {activa && (
          <>
            <form action={revisarMetaAhora.bind(null, meta.id)}>
              <button type="submit" className={boton("secundario")} disabled={pendienteDeRevision > 0}>
                {pendienteDeRevision > 0 ? "El agente la está revisando" : "Revisar ahora"}
              </button>
            </form>
            <form action={retirarMeta.bind(null, meta.id)}>
              <button type="submit" className={boton("fantasma")}>
                Retirar la meta
              </button>
            </form>
          </>
        )}
      </Encabezado>

      {revision === "pedida" && pendienteDeRevision > 0 && (
        <Aviso tono="neutro" className="mt-6">
          Le pedí al agente que revise la meta. El plan se actualiza en unos minutos.
        </Aviso>
      )}
      {falla === "alternativa" && (
        <Aviso tono="mal" className="mt-6">
          Esa alternativa ya no corresponde: la meta cambió. Revisa las que quedan.
        </Aviso>
      )}

      <div className="@container mt-7">
        <Cifras
          cifras={[
            { rotulo: "Listos", valor: `${avance.listas} de ${meta.cantidad}`, detalle: estado.nombre },
            { rotulo: "Pueden llegar", valor: avance.posibles, detalle: "si se cumple cada plazo" },
            { rotulo: "Faltan sus datos", valor: avance.sinDatos, detalle: avance.sinDatos > 0 ? "personas sin cargar" : "todas cargadas" },
            { rotulo: "Tu próximo plazo", valor: proximo ? fechaLarga(proximo).split(" ").slice(0, 2).join(" ") : "—", detalle: proximo ? fechaLarga(proximo) : "nada pendiente de tu lado" },
          ]}
        />
      </div>

      <div className="mt-7 grid gap-6">
        {activa && avance.estado === "no_alcanza" && (
          <Aviso tono="mal">
            <p className="font-medium">
              Con lo que falta, el {fechaLarga(meta.fecha)} entran {avance.posibles} de {meta.cantidad}.
            </p>
            {meta.alternativa && <p className="mt-1 text-texto-suave">El agente propone: {meta.alternativa}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {avance.alternativas.map((alternativa, i) => (
                <form key={i} action={elegirAlternativa.bind(null, meta.id, i)}>
                  <button type="submit" className={boton(i === principal ? "principal" : "secundario", "chico")}>
                    {alternativaEnPalabras(alternativa, meta.fecha)}
                  </button>
                </form>
              ))}
            </div>
          </Aviso>
        )}

        <Tarjeta
          id="plan"
          titulo="El plan del agente"
          icono={Bot}
          detalle={meta.revisadaEn ? `Revisado ${momentoCorto(meta.revisadaEn)}` : "El agente todavía no lo revisa"}
        >
          <p className="pb-4 text-15 whitespace-pre-line">
            {meta.plan ?? "En cuanto el agente revise la meta, aquí queda el plan: qué falta, para cuándo y quién lo entrega."}
          </p>
        </Tarjeta>

        <Tarjeta id="personas" titulo="Persona por persona" icono={ListChecks} detalle="Los plazos se cuentan hacia atrás desde la fecha de entrada, en días hábiles.">
          <ul className="divide-y divide-borde pb-2">
            {avance.personas.map((persona, i) => {
              const marca = ESTADO_DE_PERSONA[persona.estado];
              const caso = casoDe.get(claveDeCaso(meta.id, persona, i));
              return (
                <li key={persona.asignacionId ?? `cupo-${i}`} className="py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <p className="flex items-center gap-2.5 text-15 font-medium">
                      <span aria-hidden className={cx("size-2 rounded-full", marca.punto)} />
                      {persona.asignacionId ? (
                        <Link href={`/legajo/${persona.asignacionId}`} className="hover:underline">
                          {persona.nombre}
                        </Link>
                      ) : (
                        persona.nombre
                      )}
                      <span className="text-13 font-normal text-texto-suave">{marca.nombre}</span>
                    </p>
                    {caso && caso.estado !== "cerrado" && (
                      <Link href={`/casos?caso=${caso.id}`} className={cx(enlace, "text-13")}>
                        Ver el caso
                      </Link>
                    )}
                  </div>
                  {persona.pendientes.length > 0 ? (
                    <ul className="mt-2 grid gap-1 pl-4.5">
                      {persona.pendientes.map((pendiente) => (
                        <li key={pendiente.clave} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 text-13">
                          <span className={cx(hoy > pendiente.plazo ? "text-mal" : "text-texto")}>{pendiente.que}</span>
                          <span className="text-texto-suave">
                            {QUIEN_ENTREGA[pendiente.entrega]}, para el {fechaLarga(pendiente.plazo)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 pl-4.5 text-13 text-texto-suave">Tiene su ingreso aprobado: puede entrar.</p>
                  )}
                </li>
              );
            })}
          </ul>
          {activa && avance.sinDatos > 0 && (
            <p className="pb-4 text-13 text-texto-suave">
              Cuando cargues a alguien en{" "}
              <Link href="/contratista/cargar" className={enlace}>
                Cargar trabajador
              </Link>
              , el agente lo suma a la meta en un cupo sin datos.
            </p>
          )}
        </Tarjeta>
      </div>
    </Marco>
  );
}
