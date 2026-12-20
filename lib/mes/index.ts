import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { fechaEnChile, limiteDelMes, mesAnterior } from "@/lib/reglas";
import type { TipoDocumento } from "@/prisma/generated/enums";

export * from "./fallas";

// Los papeles que el contratista entrega para cerrar un mes. El certificado F30-1 no tiene un
// tipo propio en el modelo: se guarda como «otro», que es como lo busca el agente.
export const PAPELES_DEL_CIERRE = [
  { campo: "f30", tipo: "otro", nombre: "Certificado F30-1", obligatorio: true },
  { campo: "cotizaciones", tipo: "planilla_cotizaciones", nombre: "Planilla de cotizaciones", obligatorio: true },
  // Sin la planilla de pago el mes igual se cruza: solo queda sin comparar lo pagado.
  { campo: "pagos", tipo: "planilla_pago", nombre: "Planilla de pago", obligatorio: false },
] as const satisfies { campo: string; tipo: TipoDocumento; nombre: string; obligatorio: boolean }[];

export const primerDia = (periodo: string) => new Date(`${periodo}-01T00:00:00Z`);

/** Un mes que ya terminó, como AAAA-MM. */
export const esPeriodoCerrable = (periodo: string) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) && periodo < fechaEnChile().slice(0, 7);

/** El mes que pide la dirección, o el mes pasado si no pide uno que sirva. */
export const periodoPedido = (texto: unknown): string =>
  typeof texto === "string" && esPeriodoCerrable(texto) ? texto : mesAnterior(fechaEnChile());

type EventoDelMes = { tipo: string; datos: unknown } | null;

// De qué mes trata un evento del cierre. El agente tiene su propia versión en agente/mes.ts;
// esta existe para que las pantallas no carguen el código del agente.
export function periodoDe(evento: EventoDelMes): string | null {
  const datos = (evento?.datos ?? {}) as { periodo?: string; fecha?: string; plazo?: string };
  if (evento?.tipo === "cierre_de_mes_recibido") return datos.periodo ?? null;
  if (evento?.tipo === "plazo_vencido" && datos.plazo === "cierre_de_mes" && datos.fecha) {
    return mesAnterior(datos.fecha);
  }
  return null;
}

/**
 * El cierre de un mes de un contrato marco: los papeles que entregó el contratista, los días
 * de cada trabajador según la asistencia y según las planillas, lo que el agente observó y la
 * retención que propuso. La constructora lo ve completo; el contratista ve una retención
 * recién cuando una persona la aprobó.
 */
/**
 * `conRespuestas`: trae además cuántos días del mes confirmó cada trabajador, cuántos dijo que
 * no calzan y cuántos reclamó porque no aparecen. Lo pide solo la constructora: el empleador no
 * ve lo que respondió su trabajador.
 */
export async function cierreDelMes(ver: Alcance, periodo: string, contratoMarcoId?: string, conRespuestas = false) {
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: true, contratista: true },
  });
  const marco = contratoMarcoId ? contratos.find((c) => c.id === contratoMarcoId) : contratos[0];
  if (!marco) return null;

  const [documentos, cierres, hallazgos, propuestas, eventos] = await Promise.all([
    db.documento.findMany({
      where: {
        AND: [
          {
            contratoMarcoId: marco.id,
            asignacionId: null,
            tipo: { in: PAPELES_DEL_CIERRE.map((p) => p.tipo) },
            fecha: primerDia(periodo),
          },
          ver.documentos,
        ],
      },
      orderBy: { creadoEn: "asc" },
    }),
    db.cierreMes.findMany({
      where: { AND: [{ periodo, asignacion: { contratoMarcoId: marco.id } }, ver.cierresMes] },
      include: { asignacion: { include: { trabajador: true } } },
      orderBy: { asignacion: { trabajador: { nombre: "asc" } } },
    }),
    db.hallazgo.findMany({
      where: {
        AND: [{ contratoMarcoId: marco.id, cruce: "practica_pago", estado: "abierto" }, ver.hallazgos],
      },
      include: { evento: { select: { tipo: true, datos: true } } },
      orderBy: { creadoEn: "asc" },
    }),
    db.propuesta.findMany({
      where: { AND: [{ contratoMarcoId: marco.id, tipo: "retencion" }, ver.propuestas] },
      include: { evento: { select: { tipo: true, datos: true } }, decididaPor: true },
      orderBy: { creadaEn: "desc" },
    }),
    db.evento.findMany({
      where: {
        obraId: marco.obraId,
        tipo: "cierre_de_mes_recibido",
        estado: { in: ["pendiente", "en_proceso"] },
        datos: { path: ["periodo"], equals: periodo },
      },
      select: { datos: true },
    }),
  ]);

  const [año, mes] = periodo.split("-").map(Number) as [number, number];
  const respuestas = conRespuestas
    ? await db.registroDia.groupBy({
        by: ["asignacionId", "confirmacion"],
        where: {
          AND: [
            ver.registrosDia,
            {
              asignacion: { contratoMarcoId: marco.id },
              confirmacion: { in: ["confirmado", "no_calza"] },
              fecha: { gte: primerDia(periodo), lt: new Date(Date.UTC(año, mes, 1)) },
            },
          ],
        },
        _count: true,
      })
    : [];
  // Un día que el trabajador dice haber trabajado y no está en ningún registro: no entra en
  // los días trabajados, pero quien decide la retención tiene que verlo.
  const faltantes = conRespuestas
    ? await db.aviso.findMany({
        where: {
          AND: [
            ver.avisos,
            {
              contratoMarcoId: marco.id,
              paraEmpresaId: marco.obra.mandanteId,
              clave: { startsWith: "dia-faltante:", contains: `:${periodo}-` },
            },
          ],
        },
        select: { asignacionId: true },
      })
    : [];
  const respondio = (asignacionId: string, confirmacion: "confirmado" | "no_calza") =>
    conRespuestas
      ? (respuestas.find((r) => r.asignacionId === asignacionId && r.confirmacion === confirmacion)?._count ?? 0)
      : null;

  const limite = limiteDelMes(periodo);
  return {
    contratos,
    marco,
    periodo,
    limite,
    vencido: fechaEnChile() > limite,
    enRevision: eventos.some((e) => (e.datos as { contratoMarcoId?: string }).contratoMarcoId === marco.id),
    papeles: documentos.map((d) => ({
      documentoId: d.id,
      tipo: d.tipo,
      nombre: d.nombre,
      subidoEn: d.creadoEn,
      leido: d.lectura != null,
    })),
    faltan: PAPELES_DEL_CIERRE.filter((p) => p.obligatorio && !documentos.some((d) => d.tipo === p.tipo)).map(
      (p) => p.nombre,
    ),
    personas: cierres.map((c) => ({
      asignacionId: c.asignacionId,
      nombre: c.asignacion.trabajador.nombre,
      rut: c.asignacion.trabajador.rut,
      diasTrabajados: c.diasTrabajados,
      diasCotizados: c.diasCotizados,
      diasPagados: c.diasPagados,
      montoPagado: c.montoPagado,
      diasConfirmados: respondio(c.asignacionId, "confirmado"),
      diasQueNoCalzan: respondio(c.asignacionId, "no_calza"),
      diasQueReclamaFaltantes: conRespuestas ? faltantes.filter((f) => f.asignacionId === c.asignacionId).length : null,
    })),
    observaciones: hallazgos
      .filter((h) => periodoDe(h.evento) === periodo)
      .map(({ id, regla, descripcion, gravedad, asignacionId, arregloResumen }) => ({
        id,
        regla,
        descripcion,
        gravedad,
        asignacionId,
        arreglo: arregloResumen,
      })),
    retenciones: propuestas
      .filter((p) => periodoDe(p.evento) === periodo)
      .map((p) => ({
        propuestaId: p.id,
        estado: p.estado,
        monto: p.monto,
        fundamento: p.fundamento,
        decididaPor: p.decididaPor?.nombre ?? null,
        decididaEn: p.decididaEn,
        motivoDecision: p.motivoDecision,
      })),
  };
}
export type CierreDelMes = NonNullable<Awaited<ReturnType<typeof cierreDelMes>>>;
