"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { Prisma } from "@/prisma/generated/client";
import { encolar } from "@/lib/eventos";
import { avanceDe, claveDeAlternativa, esHabil, metasDe } from "@/lib/metas";
import { alcance } from "@/lib/permisos";
import { esFecha, fechaEnChile, fechaLarga } from "@/lib/reglas";
import { exigirUsuario } from "@/lib/sesion";

const TOPE_DE_PERSONAS = 50;

type Sesion = Awaited<ReturnType<typeof exigirUsuario>>;

function revisar(sesion: Sesion, meta: { id: string; contratoMarcoId: string; obraId: string }, clave: string) {
  return encolar(
    db,
    {
      tipo: "revision_de_meta",
      obraId: meta.obraId,
      porCuentaDe: { rol: "contratista", empresaId: sesion.quien.empresaId },
      metaId: meta.id,
      contratoMarcoId: meta.contratoMarcoId,
      fecha: fechaEnChile(),
    },
    clave,
  ).catch(() => null);
}

/**
 * El contratista declara una meta: cuántas personas entran, a qué contrato marco y qué día.
 * La web solo la guarda y despierta al agente, que arma el plan y abre los casos.
 */
export async function declararMeta(datos: FormData) {
  const sesion = await exigirUsuario("contratista");
  const texto = (campo: string) => String(datos.get(campo) ?? "").trim();
  const ver = alcance(sesion.quien);
  const fallar = (falla: string): never => redirect(`/contratista/metas?falla=${falla}`);

  const marco = await db.contratoMarco.findFirst({ where: { AND: [{ id: texto("contratoMarcoId") }, ver.contratosMarco] } });
  if (!marco) fallar("contrato");
  const fecha = texto("fecha");
  if (!esFecha(fecha) || fecha <= fechaEnChile()) fallar("fecha");
  if (!esHabil(fecha)) fallar("no_habil");
  const cantidad = Number(texto("cantidad"));
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > TOPE_DE_PERSONAS) fallar("cantidad");
  const pedidas = [...new Set(datos.getAll("asignaciones").map(String))];
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { id: { in: pedidas }, contratoMarcoId: marco!.id }] },
    select: { id: true },
  });
  if (asignaciones.length !== pedidas.length) fallar("personas");
  if (asignaciones.length > cantidad) fallar("demasiadas");

  const meta = await db.meta.create({
    data: {
      obraId: marco!.obraId,
      contratoMarcoId: marco!.id,
      fecha: new Date(`${fecha}T00:00:00Z`),
      cantidad,
      faena: texto("faena") || marco!.faena || "la faena del contrato",
      asignaciones: pedidas,
      declaradaPorId: sesion.quien.usuarioId,
    },
  });
  await db.bitacora.create({
    data: {
      obraId: meta.obraId,
      actor: "persona",
      usuarioId: sesion.quien.usuarioId,
      accion: "declarar_meta",
      contratoMarcoId: meta.contratoMarcoId,
      entrada: { metaId: meta.id, fecha, cantidad, asignaciones: pedidas },
    },
  });
  await revisar(sesion, meta, `meta:${meta.id}:declarada`);
  redirect(`/contratista/metas/${meta.id}`);
}

async function metaPropia(sesion: Sesion, metaId: string) {
  const [meta] = await metasDe(alcance(sesion.quien), { id: metaId });
  if (!meta) redirect("/contratista/metas");
  return meta;
}

/** Pide al agente que revise la meta ahora, sin esperar la mañana. Una vez por minuto. */
export async function revisarMetaAhora(metaId: string) {
  const sesion = await exigirUsuario("contratista");
  const meta = await metaPropia(sesion, metaId);
  if (meta.estado === "activa") await revisar(sesion, meta, `meta:${meta.id}:pedida:${new Date().toISOString().slice(0, 16)}`);
  redirect(`/contratista/metas/${meta.id}?revision=pedida`);
}

async function anotarEnElCaso(metaId: string, usuarioId: string, texto: string) {
  const caso = await db.caso.findUnique({ where: { clave: claveDeAlternativa(metaId) } });
  if (!caso || caso.estado === "cerrado") return;
  await db.caso.update({
    where: { id: caso.id },
    data: { estado: "cerrado", cerradoEn: new Date(), cierre: texto, plazo: null, siguientePaso: null },
  });
  await db.pasoCaso.create({ data: { casoId: caso.id, actor: "persona", usuarioId, texto } });
}

/**
 * El contratista elige una de las alternativas que el código ofrece cuando la meta ya no se
 * cumple completa. Se recalcula aquí: no se confía en lo que trae el formulario.
 */
export async function elegirAlternativa(metaId: string, opcion: number) {
  const sesion = await exigirUsuario("contratista");
  const meta = await metaPropia(sesion, metaId);
  const avance = await avanceDe(alcance(sesion.quien), meta, fechaEnChile());
  const elegida = meta.estado === "activa" && avance.estado === "no_alcanza" ? avance.alternativas[opcion] : undefined;
  if (!elegida) redirect(`/contratista/metas/${meta.id}?falla=alternativa`);

  const enLaMeta = [...meta.asignaciones, ...avance.nuevas];
  let cambio: { cantidad?: number; fecha?: Date; asignaciones?: string[] };
  let texto: string;
  if (elegida.tipo === "entrar_con_menos") {
    const llegan = new Set(avance.personas.filter((p) => p.estado !== "no_llega").flatMap((p) => (p.asignacionId ? [p.asignacionId] : [])));
    cambio = { cantidad: elegida.cantidad, asignaciones: enLaMeta.filter((id) => llegan.has(id)) };
    texto = `${sesion.nombre} eligió que entren ${elegida.cantidad} el ${fechaLarga(meta.fecha)}.`;
  } else if (elegida.tipo === "mover_fecha") {
    cambio = { fecha: new Date(`${elegida.fecha}T00:00:00Z`), asignaciones: enLaMeta };
    texto = `${sesion.nombre} movió la entrada al ${fechaLarga(elegida.fecha)}.`;
  } else {
    const fuera = avance.personas.find((p) => p.nombre === elegida.en)?.asignacionId;
    const sinElla = enLaMeta.filter((id) => id !== fuera);
    cambio = { asignaciones: [...sinElla, elegida.asignacionId] };
    texto = `${sesion.nombre} reemplazó a ${elegida.en} por ${elegida.nombre}.`;
  }
  await db.meta.update({ where: { id: meta.id }, data: { ...cambio, alternativa: null, alternativaPropuesta: Prisma.DbNull, plan: null } });
  await anotarEnElCaso(meta.id, sesion.quien.usuarioId, texto);
  await db.bitacora.create({
    data: {
      obraId: meta.obraId,
      actor: "persona",
      usuarioId: sesion.quien.usuarioId,
      accion: "elegir_alternativa_de_meta",
      contratoMarcoId: meta.contratoMarcoId,
      entrada: { metaId: meta.id, alternativa: elegida },
    },
  });
  await revisar(sesion, meta, `meta:${meta.id}:alternativa:${new Date().toISOString().slice(0, 16)}`);
  redirect(`/contratista/metas/${meta.id}`);
}

/** El contratista deja la meta sin efecto. Los casos que seguía el agente se cierran. */
export async function retirarMeta(metaId: string) {
  const sesion = await exigirUsuario("contratista");
  const meta = await metaPropia(sesion, metaId);
  await db.meta.update({ where: { id: meta.id }, data: { estado: "retirada" } });
  const abiertos = await db.caso.findMany({ where: { clave: { startsWith: `meta:${meta.id}:` }, estado: { not: "cerrado" } } });
  for (const caso of abiertos) {
    await db.caso.update({ where: { id: caso.id }, data: { estado: "cerrado", cerradoEn: new Date(), cierre: `${sesion.nombre} retiró la meta.`, plazo: null, siguientePaso: null } });
    await db.pasoCaso.create({ data: { casoId: caso.id, actor: "persona", usuarioId: sesion.quien.usuarioId, texto: `${sesion.nombre} retiró la meta. Cierro el caso.` } });
  }
  redirect("/contratista/metas");
}
