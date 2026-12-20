import { Building2, ChevronDown } from "lucide-react";
import Link from "next/link";
import { boton, cx, enlace } from "@/app/_ui/estilos";
import { conMayuscula, fechaCorta, juntar, nombreDeRegla } from "@/app/_ui/formato";
import { cargarGente, type Persona } from "@/app/_ui/Gente";
import { Marco } from "@/app/_ui/Marco";
import { Encabezado, enumerar, Vacio } from "@/app/_ui/Pagina";
import { pagosDelMes } from "@/app/_ui/pagosDelMes";
import { TARJETA } from "@/app/_ui/Tarjeta";
import { Campos } from "@/app/administrador/Detalle";
import { CLASE, cuandoVence } from "@/app/vencimientos/texto";
import { db } from "@/lib/db";
import { periodoPedido } from "@/lib/mes";
import { alcance } from "@/lib/permisos";
import { fechaLarga, nombreDelMes, pesos } from "@/lib/reglas";
import { montosEnRiesgo, NOTA_DE_RIESGO } from "@/lib/riesgo";
import { DIAS_POR_VENCER, REGLAS, semaforoDe, type ClaveDeMotivo, type Color } from "@/lib/semaforo";
import type { SesionDeUsuario } from "@/lib/sesion";
import { vencimientos } from "@/lib/vencimientos";
import { COLOR, ComoSeCalcula, cuantos, Luz, orden, type ObraConSemaforo } from "./Semaforo";

type Contratista = ObraConSemaforo["contratistas"][number];

/** Una persona, un papel o un caso: se abre al tocar su nombre, y al lado va lo que le pasa. */
type Nombrado = { id: string; nombre: string; href: string; que?: string };

const VER: Record<ClaveDeMotivo, string> = {
  retenciones: "Ver el cierre",
  papeles_vencidos_del_mes: "Ver el cierre",
  dias_sin_cotizar: "Ver el cierre",
  papeles_del_mes: "Ver el cierre",
  vencidos: "Ver lo que vence",
  por_vencer: "Ver lo que vence",
  no_en_regla: "Ver trabajadores",
  sin_revisar: "Ver trabajadores",
  casos_escalados: "Ver casos",
  casos_esperando: "Ver casos",
};

function Nombres({ nombres }: { nombres: Nombrado[] }) {
  if (nombres.length === 0) return null;
  const soloNombres = nombres.every(({ que }) => !que);
  return (
    <ul className={cx("mt-1.5 text-15", soloNombres ? "gap-x-6 sm:columns-2" : "space-y-1")}>
      {nombres.map(({ id, nombre, href, que }) => (
        <li key={id} className="break-inside-avoid max-md:py-1">
          <Link href={href} className={enlace}>
            {nombre}
          </Link>
          {que && <span className="text-texto-suave">: {que}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Todo lo que hay detrás del color de un contratista: cada problema con sus nombres y adónde ir a resolverlo. */
function Detalle({
  contratista: c,
  obra,
  nombresDe,
  riesgo,
  cierre,
}: {
  contratista: Contratista;
  obra: ObraConSemaforo;
  nombresDe: (clave: ClaveDeMotivo) => Nombrado[];
  riesgo: string | null;
  cierre: string;
}) {
  const { trabajadores, enRegla } = c.medidas;
  return (
    <div className="border-t border-borde">
      {c.motivos.length === 0 ? (
        <p className="px-5 pt-4">{c.motivo}</p>
      ) : (
        <ul aria-label="Qué resolver">
          {c.motivos.map(({ clave, color, href }) => {
            const regla = REGLAS.find((r) => r.clave === clave)!;
            return (
              <li key={clave} className="flex flex-wrap items-start gap-x-5 gap-y-2 border-b border-borde px-5 py-3.5">
                <div className="min-w-0 flex-1 basis-72">
                  <p className="flex gap-2.5 font-medium">
                    <span aria-hidden className={cx("mt-2 size-2 shrink-0 rounded-full", COLOR[color].punto)} />
                    {regla.motivo(c.medidas)}
                  </p>
                  <div className="pl-4.5">
                    {regla.consejo && <p className="text-15 text-texto-suave">{regla.consejo}</p>}
                    <Nombres nombres={nombresDe(clave)} />
                  </div>
                </div>
                <Link href={href} className={cx(boton("secundario", "chico"), "max-sm:ml-4.5")}>
                  {VER[clave]}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <div className="px-5 py-4">
        <Campos
          campos={[
            { rotulo: "Faena", valor: c.faena ? `${conMayuscula(c.faena)}.` : "Se sabrá al leer el contrato marco." },
            {
              rotulo: "En regla",
              valor:
                trabajadores === 0
                  ? "Todavía no tiene trabajadores."
                  : `${enRegla} de ${cuantos(trabajadores, "trabajador", "trabajadores")} (${Math.round((enRegla / trabajadores) * 100)} %).`,
            },
            { rotulo: "Cierre del mes", valor: cierre },
            riesgo !== null && { rotulo: "Monto en riesgo", valor: riesgo },
            obra.responsables.length > 0 && {
              rotulo: "Responsables",
              valor: `${enumerar(obra.responsables, obra.responsables.length)}, administración de obra.${
                obra.administrativos.length > 0 ? ` ${enumerar(obra.administrativos, obra.administrativos.length)}, administrativo.` : ""
              }`,
            },
          ]}
        />
      </div>
    </div>
  );
}

const razonDe = (persona: Persona) => {
  const porRegla = [...Map.groupBy(persona.hallazgos, ({ regla }) => regla)];
  return porRegla.length === 0
    ? (persona.veredictoRazon ?? "el detalle está en su legajo.")
    : porRegla.map(([regla, grupo]) => `${nombreDeRegla(regla)}. ${juntar(grupo.map(({ descripcion }) => descripcion))}`).join(" ");
};

/**
 * Las obras de la constructora, una línea por contratista con su color. Al tocarla se abre qué hay
 * que resolver, con nombres y fechas, y lo que respalda el color.
 */
export async function ListaPorObra({ sesion }: { sesion: SesionDeUsuario }) {
  const ver = alcance(sesion.quien);
  const periodo = periodoPedido(undefined);
  const mes = nombreDelMes(periodo);
  const [obras, riesgos, { contratos, gente }, porVencer, casos, conContacto] = await Promise.all([
    semaforoDe(sesion.quien),
    montosEnRiesgo(sesion.quien),
    cargarGente(ver),
    vencimientos(ver),
    db.caso.findMany({
      where: { AND: [ver.casos, { estado: { in: ["esperando_respuesta", "esperando_aprobacion", "escalado"] } }] },
      select: { id: true, titulo: true, estado: true, contratoMarcoId: true },
    }),
    // La persona que lleva la cuenta de cada contratista en la plataforma.
    db.contratoMarco.findMany({
      where: ver.contratosMarco,
      select: {
        id: true,
        contratista: { select: { usuarios: { where: { rol: "contratista" }, orderBy: { creadoEn: "asc" }, take: 1, select: { nombre: true } } } },
      },
    }),
  ]);
  const pagos = await pagosDelMes(ver, contratos, periodo);

  // Los mismos filtros con que el semáforo cuenta, para que los nombres sumen lo que dice la frase.
  const nombresDe = (contratoMarcoId: string) => (clave: ClaveDeMotivo): Nombrado[] => {
    const suya = gente.filter((p) => p.contratoMarcoId === contratoMarcoId && p.ingreso !== "rechazado");
    const aPersona = (p: Persona, que?: string) => ({ id: p.id, nombre: p.trabajador.nombre, href: `/legajo/${p.id}`, que });
    const aprobadas = new Set(suya.filter((p) => p.ingreso === "aprobado").map((p) => p.id));
    const vencen = porVencer.filter((v) => v.contratoMarcoId === contratoMarcoId && (v.asignacionId === null || aprobadas.has(v.asignacionId)));
    const aVencimiento = (v: (typeof porVencer)[number]) => ({
      id: `${v.clase}-${v.clave}`,
      nombre: v.asignacionId ? v.quien : CLASE.contrato_marco,
      href: v.asignacionId ? `/legajo/${v.asignacionId}` : `/contrato-marco/${v.contratoMarcoId}`,
      que: `${v.asignacionId ? `${CLASE[v.clase].toLowerCase()}. ` : ""}${cuandoVence(v)}, el ${fechaCorta(new Date(`${v.fecha}T00:00:00Z`))}.`,
    });
    const aCaso = ({ id, titulo }: (typeof casos)[number]) => ({ id, nombre: titulo, href: `/casos?caso=${id}` });
    const susCasos = casos.filter((caso) => caso.contratoMarcoId === contratoMarcoId);
    switch (clave) {
      case "dias_sin_cotizar":
        return (pagos.find(({ id }) => id === contratoMarcoId)?.personas ?? [])
          .filter((p) => p.diasCotizados != null && p.diasCotizados < p.diasTrabajados)
          .map((p) => ({
            id: p.asignacionId,
            nombre: p.nombre,
            href: `/legajo/${p.asignacionId}`,
            que: `trabajó ${cuantos(p.diasTrabajados, "día", "días")} en ${mes} y tiene ${p.diasCotizados} cotizados.`,
          }));
      case "vencidos":
        return vencen.filter(({ dias }) => dias < 0).map(aVencimiento);
      case "por_vencer":
        return vencen.filter(({ dias }) => dias >= 0 && dias <= DIAS_POR_VENCER).map(aVencimiento);
      case "no_en_regla":
        return suya.filter((p) => p.veredicto === "no_apto" || p.veredicto === "observado").map((p) => aPersona(p, razonDe(p)));
      case "sin_revisar":
        return suya.filter((p) => p.veredicto === null).map((p) => aPersona(p));
      case "casos_escalados":
        return susCasos.filter(({ estado }) => estado === "escalado").map(aCaso);
      case "casos_esperando":
        return susCasos.filter(({ estado }) => estado !== "escalado").map(aCaso);
      default:
        return [];
    }
  };

  const riesgoDe = (contratoMarcoId: string) => {
    const riesgo = riesgos[contratoMarcoId];
    if (!riesgo || riesgo.monto <= 0) return null;
    return `${pesos(riesgo.monto)} estimados, por ${cuantos(riesgo.dias, "día sin cotizar", "días sin cotizar")} de ${cuantos(riesgo.trabajadores, "trabajador", "trabajadores")} en ${nombreDelMes(riesgo.periodo)}. ${NOTA_DE_RIESGO}`;
  };

  const cierreDe = ({ contratoMarcoId, medidas: { cierre } }: Contratista) => {
    if (!cierre.exigible) return `${conMayuscula(mes)}. Nadie registra días trabajados.`;
    if (cierre.faltan.length === 0) return `${conMayuscula(mes)}. Papeles completos.`;
    const pago = pagos.find(({ id }) => id === contratoMarcoId);
    return `${conMayuscula(mes)}. Falta: ${cierre.faltan.join(", ")}.${pago ? ` ${pago.vencido ? "Venció" : "Vence"} el ${fechaLarga(pago.limite)}.` : ""}`;
  };

  const contactoDe = new Map(conContacto.map(({ id, contratista }) => [id, contratista.usuarios[0]?.nombre]));
  const contratoDe = new Map(contratos.map((contrato) => [contrato.id, contrato]));
  const empresas = new Set(contratos.map(({ contratistaId }) => contratistaId)).size;
  // Una misma empresa puede estar en varias obras: se dice, para que no parezcan dos contratistas distintos.
  const tambienEn = (contratoMarcoId: string) => {
    const este = contratoDe.get(contratoMarcoId);
    return [...new Set(contratos.filter((c) => c.contratistaId === este?.contratistaId && c.obraId !== este.obraId).map((c) => c.obra.nombre))];
  };
  const conteoDe = (contratistas: Contratista[]) => {
    const conteo = (["rojo", "amarillo", "verde"] as const)
      .map((color: Color) => [contratistas.filter((c) => c.color === color).length, color] as const)
      .filter(([n]) => n > 0)
      .map(([n, color]) => `${n} en ${color}`);
    return conteo.length === 0 ? "Sin contratistas todavía" : `${cuantos(contratistas.length, "contratista", "contratistas")}: ${enumerar(conteo)}`;
  };

  return (
    <Marco sesion={sesion} lienzo={obras.length > 0}>
      <div className="max-w-3xl">
        <Encabezado
          titulo="Todas las obras"
          estado={empresas > 0 ? `${cuantos(obras.length, "obra", "obras")} y ${cuantos(empresas, "contratista", "contratistas")}.` : undefined}
        />

        {obras.length === 0 && (
          <div className="mt-6">
            <Vacio>Todavía no hay obras a tu cargo.</Vacio>
          </div>
        )}

        {obras
          .toSorted((a, b) => orden(b.color) - orden(a.color))
          .map((obra) => (
            <section
              key={obra.id}
              id={`obra-${obra.id}`}
              aria-labelledby={`titulo-${obra.id}`}
              className="mt-7 overflow-hidden rounded-bloque border border-borde-fuerte"
            >
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-borde-fuerte bg-primario-suave px-5 py-3.5">
                <Building2 aria-hidden size={24} strokeWidth={1.75} className="shrink-0 text-primario" />
                <div className="min-w-0 flex-1">
                  <p className="text-13 font-medium text-primario">Obra</p>
                  <h2 id={`titulo-${obra.id}`} className="text-19 font-semibold">
                    {obra.nombre}
                  </h2>
                  <p className="text-13 text-texto-suave">{conteoDe(obra.contratistas)}</p>
                </div>
                <Link href={`/expediente/${obra.id}`} className={cx(boton("secundario", "chico"), "bg-superficie")}>
                  Expediente
                </Link>
              </div>
              {obra.contratistas.length > 0 && (
                <ul className="space-y-3 p-3">
                  {obra.contratistas
                    .toSorted((a, b) => orden(b.color) - orden(a.color))
                    .map((c) => {
                      const contacto = contactoDe.get(c.contratoMarcoId);
                      const otras = tambienEn(c.contratoMarcoId);
                      return (
                        <li key={c.contratoMarcoId} className={cx(TARJETA, "overflow-hidden")}>
                          <details name="obras" className="group/fila">
                            <summary className="flex cursor-pointer list-none items-center gap-3.5 px-5 py-4 hover:bg-hundido/60 max-sm:px-4 [&::-webkit-details-marker]:hidden">
                              <span className="flex min-w-0 flex-1 items-start gap-x-3.5 gap-y-2 max-sm:flex-col">
                                <span className="w-22 shrink-0 sm:pt-0.5">
                                  <Luz color={c.color} />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-19 font-semibold text-balance">{c.contratista}</span>
                                  <span className="block text-15 text-texto-suave">
                                    {c.faena ? `Contratista de ${c.faena.toLowerCase()}` : "Contratista, faena por leer"}
                                  </span>
                                  {contacto && <span className="block text-15">{contacto}</span>}
                                  {otras.length > 0 && <span className="block text-13 text-texto-suave">También trabaja en {enumerar(otras)}</span>}
                                </span>
                                <span className="shrink-0 text-13 text-texto-suave tabular-nums sm:pt-1">
                                  {c.medidas.trabajadores === 0 ? "Sin trabajadores" : `${c.medidas.enRegla} de ${c.medidas.trabajadores} en regla`}
                                </span>
                              </span>
                              <ChevronDown
                                aria-hidden
                                size={18}
                                strokeWidth={1.75}
                                className="shrink-0 text-texto-tenue transition-transform duration-150 group-open/fila:rotate-180"
                              />
                            </summary>
                            <Detalle contratista={c} obra={obra} nombresDe={nombresDe(c.contratoMarcoId)} riesgo={riesgoDe(c.contratoMarcoId)} cierre={cierreDe(c)} />
                          </details>
                        </li>
                      );
                    })}
                </ul>
              )}
            </section>
          ))}

        <ComoSeCalcula />
      </div>
    </Marco>
  );
}
