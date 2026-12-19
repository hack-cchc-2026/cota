import { db } from "@/lib/db";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { fechaConAno, fechaEnChile } from "@/lib/reglas/fechas";
import { PropuestaDelCaso } from "@/lib/tipos/caso";
import {
  aprobacionesSeguidas,
  CON_PERMISO,
  debeOfrecer,
  preguntaDeOferta,
  sePuedeDar,
  type ClaseConPermiso,
  type Decision,
} from "./reglas";

export const FALLAS_DE_PERMISO = {
  no_existe: "Ese permiso no existe o no es de tu obra.",
  no_se_permite: "Eso el agente no lo hace solo: tiene consecuencias que no se deshacen.",
  no_te_toca: "Ese permiso lo da quien decide esas propuestas.",
  sin_racha: "Todavía no hay suficientes aprobaciones seguidas para dar este permiso.",
  ya_existe: "El agente ya tiene ese permiso.",
} as const;
export type FallaDePermiso = keyof typeof FALLAS_DE_PERMISO;

export class RechazoDePermiso extends Error {
  constructor(public falla: FallaDePermiso) {
    super(falla);
  }
}

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const [tipoDe, accionDe] = [(clase: string) => clase.split(":")[0]!, (clase: string) => clase.split(":")[1]!];

/** «19 de diciembre de 2026», como lo dice el agente al actuar por el permiso. */
export const fechaDelPermiso = (momento: Date) => fechaConAno(fechaEnChile(momento));

/** Desde cuándo se cuenta: la última vez que una persona decidió sobre este permiso. */
async function ultimaDecision(contratoMarcoId: string, clase: string) {
  const ultimo = await db.permisoDelAgente.findFirst({ where: { contratoMarcoId, clase }, orderBy: { decididoEn: "desc" } });
  if (!ultimo) return { vigente: null, desde: new Date(0) };
  return {
    vigente: ultimo.estado === "concedido" ? ultimo : null,
    desde: ultimo.retiradoEn && ultimo.retiradoEn > ultimo.decididoEn ? ultimo.retiradoEn : ultimo.decididoEn,
  };
}

/**
 * Las decisiones de personas sobre esta clase de propuesta en el contrato marco, de la más nueva
 * a la más antigua. Una aprobación cuenta como cambiada si alguien completó el borrador antes.
 */
async function decisiones(contratoMarcoId: string, clase: string, desde: Date): Promise<Decision[]> {
  const filas = await db.bitacora.findMany({
    where: { contratoMarcoId, actor: "persona", accion: { in: ["aprobar_caso", "rechazar_caso"] }, creadaEn: { gt: desde } },
    orderBy: { creadaEn: "desc" },
    take: 100,
  });
  const leidas = filas.flatMap((fila) => {
    const entrada = (fila.entrada ?? {}) as { casoId?: string; tipo?: string; accion?: string };
    if (entrada.tipo !== tipoDe(clase)) return [];
    if (fila.accion === "aprobar_caso" && entrada.accion !== accionDe(clase)) return [];
    return [{ aprobada: fila.accion === "aprobar_caso", casoId: entrada.casoId ?? "", porUsuarioId: fila.usuarioId }];
  });
  const casos = await db.caso.findMany({ where: { id: { in: leidas.map((d) => d.casoId) } }, select: { id: true, propuesta: true } });
  const documentoDe = new Map(casos.map((c) => [c.id, PropuestaDelCaso.safeParse(c.propuesta).data?.documentoId ?? null]));
  const completados = new Set(
    (
      await db.bitacora.findMany({ where: { contratoMarcoId, accion: "completar_borrador" }, select: { entrada: true } })
    ).map((fila) => (fila.entrada as { documentoId?: string } | null)?.documentoId),
  );
  return leidas.map((d) => ({
    aprobada: d.aprobada,
    porUsuarioId: d.porUsuarioId,
    cambiada: completados.has(documentoDe.get(d.casoId) ?? undefined),
  }));
}

/** Cuántas aprobaciones seguidas hay hoy, desde la última decisión sobre el permiso. */
export async function rachaDe(contratoMarcoId: string, clase: string) {
  const { vigente, desde } = await ultimaDecision(contratoMarcoId, clase);
  return { vigente, seguidas: aprobacionesSeguidas(await decisiones(contratoMarcoId, clase, desde)) };
}

const ladoDe = (quien: Usuario) => (quien.rol === "contratista" ? "contratista" : "mandante");

/** Las preguntas que el agente le hace a quien mira: solo a quien decide esa clase de propuesta. */
export async function ofertasPara(quien: Usuario) {
  if (!puede(quien, "dar_permiso_al_agente")) return [];
  const marcos = await db.contratoMarco.findMany({
    where: alcance(quien).contratosMarco,
    select: { id: true, obraId: true, obra: { select: { nombre: true } } },
  });
  const ofertas = [];
  for (const marco of marcos) {
    for (const clase of Object.keys(CON_PERMISO) as ClaseConPermiso[]) {
      if (CON_PERMISO[clase].decide !== ladoDe(quien)) continue;
      const { vigente, seguidas } = await rachaDe(marco.id, clase);
      if (!debeOfrecer(clase, seguidas.length, Boolean(vigente))) continue;
      ofertas.push({
        contratoMarcoId: marco.id,
        obra: marco.obra.nombre,
        clase,
        seguidas: seguidas.length,
        pregunta: preguntaDeOferta(clase, seguidas, quien.usuarioId),
      });
    }
  }
  return ofertas;
}
export type Oferta = Awaited<ReturnType<typeof ofertasPara>>[number];

/** Lo que el agente hace solo en las obras de quien mira, con quién se lo dio y desde cuándo. */
export async function permisosVigentes(quien: Usuario) {
  const marcos = await db.contratoMarco.findMany({
    where: alcance(quien).contratosMarco,
    select: { id: true, obra: { select: { nombre: true } }, contratista: { select: { razonSocial: true } } },
  });
  const permisos = await db.permisoDelAgente.findMany({
    where: { contratoMarcoId: { in: marcos.map((m) => m.id) }, estado: "concedido" },
    orderBy: { decididoEn: "desc" },
  });
  const usuarios = await db.usuario.findMany({ where: { id: { in: permisos.map((p) => p.decididoPorId) } }, select: { id: true, nombre: true } });
  const marcoDe = new Map(marcos.map((m) => [m.id, m]));
  const nombreDe = new Map(usuarios.map((u) => [u.id, u.nombre]));
  // Una clase que dejó de estar en la lista no se muestra como vigente: el agente tampoco la usa.
  return permisos.flatMap((p) => {
    const marco = marcoDe.get(p.contratoMarcoId ?? "");
    if (!marco || !sePuedeDar(p.clase)) return [];
    return [
      {
        id: p.id,
        obra: marco.obra.nombre,
        contratista: marco.contratista.razonSocial,
        queHace: CON_PERMISO[p.clase].queHace,
        plural: CON_PERMISO[p.clase].plural,
        desde: fechaDelPermiso(p.decididoEn),
        dadoPor: nombreDe.get(p.decididoPorId) ?? "una persona",
        aprobacionesSeguidas: p.aprobacionesSeguidas,
      },
    ];
  });
}

async function marcoDe(quien: Usuario, contratoMarcoId: string) {
  const marco = await db.contratoMarco.findFirst({ where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] } });
  if (!marco) throw new RechazoDePermiso("no_existe");
  return marco;
}

/**
 * Quien decide una clase de propuesta acepta que el agente la haga solo. El servidor vuelve a
 * comprobar todo: que la clase se pueda dar, que sea de su lado y que la racha alcance.
 */
export async function darPermiso(quien: Usuario, nombre: string, contratoMarcoId: string, clase: string) {
  if (!sePuedeDar(clase)) throw new RechazoDePermiso("no_se_permite");
  if (!puede(quien, "dar_permiso_al_agente") || CON_PERMISO[clase].decide !== ladoDe(quien)) {
    throw new RechazoDePermiso("no_te_toca");
  }
  const marco = await marcoDe(quien, contratoMarcoId);
  const { vigente, seguidas } = await rachaDe(marco.id, clase);
  if (vigente) throw new RechazoDePermiso("ya_existe");
  if (!debeOfrecer(clase, seguidas.length, false)) throw new RechazoDePermiso("sin_racha");
  await db.$transaction([
    db.permisoDelAgente.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        clase,
        estado: "concedido",
        aprobacionesSeguidas: seguidas.length,
        decididoPorId: quien.usuarioId,
      },
    }),
    db.bitacora.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "dar_permiso_al_agente",
        entrada: { clase, aprobacionesSeguidas: seguidas.length, nombre },
      },
    }),
  ]);
}

/** Dice que no a la pregunta: el agente vuelve a contar desde cero antes de preguntar otra vez. */
export async function declinarPermiso(quien: Usuario, contratoMarcoId: string, clase: string) {
  if (!sePuedeDar(clase)) throw new RechazoDePermiso("no_se_permite");
  if (!puede(quien, "dar_permiso_al_agente") || CON_PERMISO[clase].decide !== ladoDe(quien)) {
    throw new RechazoDePermiso("no_te_toca");
  }
  const marco = await marcoDe(quien, contratoMarcoId);
  const { vigente, seguidas } = await rachaDe(marco.id, clase);
  if (vigente) throw new RechazoDePermiso("ya_existe");
  await db.$transaction([
    db.permisoDelAgente.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        clase,
        estado: "declinado",
        aprobacionesSeguidas: seguidas.length,
        decididoPorId: quien.usuarioId,
      },
    }),
    db.bitacora.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "declinar_permiso_al_agente",
        entrada: { clase },
      },
    }),
  ]);
}

/** Cualquiera de las dos partes puede quitar un permiso, en cualquier momento. */
export async function quitarPermiso(quien: Usuario, permisoId: string) {
  if (!puede(quien, "quitar_permiso_al_agente")) throw new RechazoDePermiso("no_existe");
  const permiso = await db.permisoDelAgente.findUnique({ where: { id: permisoId } });
  if (!permiso?.contratoMarcoId || permiso.estado !== "concedido") throw new RechazoDePermiso("no_existe");
  const marco = await marcoDe(quien, permiso.contratoMarcoId);
  await db.$transaction(async (tx) => {
    const { count } = await tx.permisoDelAgente.updateMany({
      where: { id: permiso.id, estado: "concedido" },
      data: { estado: "retirado", retiradoEn: new Date(), retiradoPorId: quien.usuarioId },
    });
    if (count === 0) throw new RechazoDePermiso("no_existe");
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "quitar_permiso_al_agente",
        entrada: { clase: permiso.clase, permisoId: permiso.id },
      },
    });
  });
}

/** El permiso vigente para esta clase en el contrato marco, o null. Lo usa el agente antes de actuar solo. */
export async function permisoVigente(contratoMarcoId: string, clase: string) {
  if (!sePuedeDar(clase)) return null;
  return (await ultimaDecision(contratoMarcoId, clase)).vigente;
}
