import { db } from "@/lib/db";
import { estadoDelMes } from "@/lib/expediente";
import { PAPELES_DEL_CIERRE, primerDia } from "@/lib/mes";
import { alcance, type Quien } from "@/lib/permisos";
import { fechaEnChile, limiteDelMes, mesAnterior } from "@/lib/reglas";
import { vencimientos } from "@/lib/vencimientos";
import { luzDe, peorColor, type Luz } from "./calculo";
import { DIAS_POR_VENCER, type Destino, type Medidas } from "./reglas";

export * from "./calculo";
export * from "./reglas";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const OBLIGATORIOS = PAPELES_DEL_CIERRE.filter((p) => p.obligatorio);

/** Adónde ir para resolver cada motivo. El contratista tiene su propia pantalla del cierre. */
function enlaceDe(destino: Destino, quien: Usuario, contratoMarcoId: string, periodo: string): string {
  const esContratista = quien.rol === "contratista";
  switch (destino) {
    case "cierre":
      return esContratista ? "/contratista/cierre" : `/cierre?contrato=${contratoMarcoId}&periodo=${periodo}`;
    case "vencimientos":
      return "/vencimientos";
    case "casos":
      return "/casos";
    case "trabajadores":
      return "/trabajadores";
  }
}

/**
 * El semáforo de todas las obras que ve quien mira: por obra, sus contratistas con su color, el
 * motivo y lo que lo respalda. La constructora ve todos los suyos; un contratista, solo el suyo.
 */
export async function semaforoDe(quien: Usuario, hoy: string = fechaEnChile()) {
  const ver = alcance(quien);
  const periodo = mesAnterior(hoy);
  const plazoVencido = hoy > limiteDelMes(periodo);

  const [obras, marcos, todosLosVencimientos] = await Promise.all([
    db.obra.findMany({
      where: ver.obras,
      orderBy: { nombre: "asc" },
      include: { usuarios: { where: { rol: { in: ["administrador_obra", "administrativo_obra"] } }, select: { nombre: true, rol: true } } },
    }),
    db.contratoMarco.findMany({
      where: ver.contratosMarco,
      orderBy: { creadoEn: "asc" },
      include: {
        contratista: { select: { razonSocial: true } },
        asignaciones: { where: { AND: [ver.asignaciones, { ingreso: { not: "rechazado" } }] }, select: { id: true, veredicto: true, ingreso: true } },
      },
    }),
    vencimientos(ver, hoy),
  ]);
  const ids = marcos.map((m) => m.id);

  const [papeles, cierres, casos, retenciones] = await Promise.all([
    db.documento.findMany({
      where: {
        AND: [
          { contratoMarcoId: { in: ids }, asignacionId: null, tipo: { in: OBLIGATORIOS.map((p) => p.tipo) }, fecha: primerDia(periodo) },
          ver.documentos,
        ],
      },
      select: { contratoMarcoId: true, tipo: true },
    }),
    db.cierreMes.findMany({
      where: { AND: [{ periodo, asignacion: { contratoMarcoId: { in: ids } } }, ver.cierresMes] },
      select: { diasTrabajados: true, diasCotizados: true, asignacion: { select: { contratoMarcoId: true } } },
    }),
    db.caso.groupBy({
      by: ["contratoMarcoId", "estado"],
      where: { AND: [ver.casos, { contratoMarcoId: { in: ids }, estado: { in: ["esperando_respuesta", "esperando_aprobacion", "escalado"] } }] },
      _count: true,
    }),
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { contratoMarcoId: { in: ids }, tipo: "retencion", estado: "aprobada", liberadaEn: null }] },
      select: { contratoMarcoId: true, monto: true },
    }),
  ]);

  const contratistas = marcos.map((marco) => {
    const aprobadas = new Set(marco.asignaciones.filter((a) => a.ingreso === "aprobado").map((a) => a.id));
    // Lo que vence importa si la persona puede entrar, o si es el contrato marco mismo.
    const suyos = todosLosVencimientos.filter(
      (v) => v.contratoMarcoId === marco.id && (v.asignacionId === null || aprobadas.has(v.asignacionId)),
    );
    const delMes = cierres.filter((c) => c.asignacion.contratoMarcoId === marco.id);
    const entregados = new Set(papeles.filter((p) => p.contratoMarcoId === marco.id).map((p) => p.tipo));
    const casosDe = (estado: string) =>
      casos.filter((c) => c.contratoMarcoId === marco.id && c.estado === estado).reduce((n, c) => n + c._count, 0);
    const retenidas = retenciones.filter((r) => r.contratoMarcoId === marco.id);
    const medidas: Medidas = {
      trabajadores: marco.asignaciones.length,
      enRegla: marco.asignaciones.filter((a) => a.veredicto === "apto").length,
      noAptos: marco.asignaciones.filter((a) => a.veredicto === "no_apto").length,
      observados: marco.asignaciones.filter((a) => a.veredicto === "observado").length,
      sinRevisar: marco.asignaciones.filter((a) => a.veredicto === null).length,
      vencidos: suyos.filter((v) => v.dias < 0).length,
      porVencer: suyos.filter((v) => v.dias >= 0 && v.dias <= DIAS_POR_VENCER).length,
      cierre: {
        periodo,
        exigible: delMes.some((c) => c.diasTrabajados > 0),
        faltan: OBLIGATORIOS.filter((p) => !entregados.has(p.tipo)).map((p) => p.nombre),
        plazoVencido,
        diasSinCotizar: delMes.filter((c) => estadoDelMes(c) === "dias_sin_cotizar").length,
      },
      casosEsperando: casosDe("esperando_respuesta") + casosDe("esperando_aprobacion"),
      casosEscalados: casosDe("escalado"),
      retenciones: retenidas.length,
      montoRetenido: retenidas.reduce((total, r) => total + (r.monto ?? 0), 0),
    };
    const luz: Luz = luzDe(medidas, quien.rol === "contratista" ? "contratista" : "mandante");
    return {
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      contratista: marco.contratista.razonSocial,
      faena: marco.faena,
      ...luz,
      motivos: luz.motivos.map((m) => ({ ...m, href: enlaceDe(m.destino, quien, marco.id, periodo) })),
      medidas,
    };
  });

  return obras.map((obra) => {
    const suyos = contratistas.filter((c) => c.obraId === obra.id);
    return {
      id: obra.id,
      nombre: obra.nombre,
      color: peorColor(suyos.map((c) => c.color)),
      // Quien responde por la obra: sus administradores de obra, y quien lleva el día a día.
      responsables: obra.usuarios.filter((u) => u.rol === "administrador_obra").map((u) => u.nombre),
      administrativos: obra.usuarios.filter((u) => u.rol === "administrativo_obra").map((u) => u.nombre),
      contratistas: suyos,
    };
  });
}
export type ObraConSemaforo = Awaited<ReturnType<typeof semaforoDe>>[number];

