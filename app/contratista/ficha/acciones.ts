"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { comoDia, enPlazoDelMarco, esDiaUsable, RechazoDelDia } from "@/lib/dia";
import { encolar } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import type { Prisma } from "@/prisma/generated/client";

const LARGO_DE_FAENA = 120;

type Declarado = { enFicha: boolean; fichaDiariaId: string; faenaDeclarada: string | null; asignacionId: string };

/**
 * Deja a una persona en la ficha del día. El día de una persona en la obra es una sola fila,
 * por RUT, y la comparten la ficha y la asistencia: si esa fila ya es de la gente de otro
 * contrato marco, no se toca. Si no, un contratista que cargue a alguien con el RUT de un
 * trabajador ajeno se quedaría con su día y con lo que ese trabajador respondió.
 */
async function declarar(
  tx: Prisma.TransactionClient,
  marco: { id: string; obraId: string },
  dia: Date,
  persona: { rut: string; nombre: string },
  declarado: Declarado,
) {
  const llave = { obraId_fecha_rut: { obraId: marco.obraId, fecha: dia, rut: persona.rut } };
  const existente = await tx.registroDia.findUnique({
    where: llave,
    select: { asignacion: { select: { contratoMarcoId: true } } },
  });
  if (existente?.asignacion && existente.asignacion.contratoMarcoId !== marco.id) throw new RechazoDelDia("dia_de_otro");
  await tx.registroDia.upsert({
    where: llave,
    update: declarado,
    create: { ...declarado, obraId: marco.obraId, fecha: dia, rut: persona.rut, nombre: persona.nombre },
  });
}

/**
 * El contratista declara quién vino hoy y en qué trabajó, y cierra la ficha. La web solo
 * guarda y deja el evento: el cruce con la asistencia lo hace el agente, después. Una ficha
 * cerrada no se vuelve a abrir, así que cerrarla sin nadie pide confirmarlo (`sinNadie`).
 */
export async function cerrarFicha(datos: FormData) {
  const sesion = await exigirUsuario("contratista");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const destino = new URLSearchParams({ contrato: texto("contratoMarcoId"), fecha: texto("fecha") });

  try {
    await guardar(sesion.quien, texto);
  } catch (error) {
    if (!(error instanceof RechazoDelDia)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/contratista/ficha?${destino}`);
}

const faenaDe = (texto: (campo: string) => string, asignacionId: string) =>
  (texto(`faena-${asignacionId}`) || texto("faenaDelDia")).slice(0, LARGO_DE_FAENA) || null;

async function guardar(
  quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"],
  texto: (campo: string) => string,
) {
  if (!puede(quien, "cerrar_ficha_del_dia")) throw new RechazoDelDia("no_existe");
  const ver = alcance(quien);
  const fecha = texto("fecha");
  if (!esDiaUsable(fecha)) throw new RechazoDelDia("fecha_invalida");

  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: texto("contratoMarcoId") }, ver.contratosMarco] },
  });
  if (!marco) throw new RechazoDelDia("no_existe");
  if (!enPlazoDelMarco(marco, fecha)) throw new RechazoDelDia("fuera_de_plazo");
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [{ contratoMarcoId: marco.id }, ver.asignaciones] },
    include: { trabajador: true },
  });
  // Sin RUT no hay cómo cruzar a la persona con la asistencia. La faena se declara para todo el
  // día (`faenaDelDia`) y, si alguien trabajó en otra cosa, por persona (`faena-<id>`).
  const vinieron = asignaciones.flatMap(({ id, trabajador: { rut, nombre } }) =>
    rut && texto(`vino-${id}`) === "si" ? [{ asignacionId: id, rut, nombre, faena: faenaDe(texto, id) }] : [],
  );

  if (vinieron.length === 0 && texto("sinNadie") !== "si") throw new RechazoDelDia("sin_nadie");

  const dia = comoDia(fecha);
  await db.$transaction(async (tx) => {
    const llave = { contratoMarcoId: marco.id, fecha: dia };
    const ficha = await tx.fichaDiaria.upsert({ where: { contratoMarcoId_fecha: llave }, update: {}, create: llave });
    // Se cierra primero y solo si sigue abierta: de dos envíos a la vez, el segundo espera a
    // que termine el primero, ya no encuentra la ficha abierta y no deja un segundo evento.
    const { count } = await tx.fichaDiaria.updateMany({
      where: { id: ficha.id, cerradaEn: null },
      data: { cerradaEn: new Date(), cerradaPorId: quien.usuarioId },
    });
    if (count === 0) throw new RechazoDelDia("ya_cerrada");

    for (const { asignacionId, rut, nombre, faena } of vinieron) {
      await declarar(tx, marco, dia, { rut, nombre }, { enFicha: true, fichaDiariaId: ficha.id, faenaDeclarada: faena, asignacionId });
    }
    await encolar(tx, {
      tipo: "ficha_diaria_recibida",
      obraId: marco.obraId,
      porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
      contratoMarcoId: marco.id,
      fichaDiariaId: ficha.id,
      fecha,
    });
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "cerrar_ficha_del_dia",
        contratoMarcoId: marco.id,
        entrada: { fecha, vinieron: vinieron.map(({ asignacionId, faena }) => ({ asignacionId, faena })) },
      },
    });
  });
}

const MOTIVO_MINIMO = 15;

/**
 * Corrige una ficha ya cerrada: agrega o saca personas, con un motivo escrito. No la reabre:
 * la corrección queda en la bitácora con lo que cambió, y el agente vuelve a cruzar el día.
 */
export async function corregirFicha(datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const destino = new URLSearchParams({ contrato: texto("contratoMarcoId"), fecha: texto("fecha") });

  try {
    if (!puede(quien, "cerrar_ficha_del_dia")) throw new RechazoDelDia("no_existe");
    const ver = alcance(quien);
    const fecha = texto("fecha");
    if (!esDiaUsable(fecha)) throw new RechazoDelDia("fecha_invalida");
    const marco = await db.contratoMarco.findFirst({
      where: { AND: [{ id: texto("contratoMarcoId") }, ver.contratosMarco] },
    });
    if (!marco) throw new RechazoDelDia("no_existe");
    const motivo = texto("motivo");
    if (motivo.length < MOTIVO_MINIMO) throw new RechazoDelDia("falta_motivo");

    const dia = comoDia(fecha);
    const [ficha, asignaciones] = await Promise.all([
      db.fichaDiaria.findFirst({
        where: { AND: [{ contratoMarcoId: marco.id, fecha: dia, cerradaEn: { not: null } }, ver.fichasDiarias] },
        include: { registros: { where: { enFicha: true } } },
      }),
      db.asignacion.findMany({
        where: { AND: [{ contratoMarcoId: marco.id }, ver.asignaciones] },
        include: { trabajador: true },
      }),
    ]);
    if (!ficha) throw new RechazoDelDia("no_cerrada");

    const antes = new Set(ficha.registros.map((r) => r.asignacionId));
    const ahora = asignaciones.filter(({ id, trabajador }) => trabajador.rut && texto(`vino-${id}`) === "si");
    const agregados = ahora.filter(({ id }) => !antes.has(id));
    const quitados = ficha.registros.filter((r) => !ahora.some(({ id }) => id === r.asignacionId));
    if (agregados.length === 0 && quitados.length === 0) throw new RechazoDelDia("sin_cambios");

    await db.$transaction(async (tx) => {
      for (const { id, trabajador } of agregados) {
        const declarado = { enFicha: true, fichaDiariaId: ficha.id, asignacionId: id, faenaDeclarada: faenaDe(texto, id) };
        await declarar(tx, marco, dia, { rut: trabajador.rut!, nombre: trabajador.nombre }, declarado);
      }
      await tx.registroDia.updateMany({
        where: { id: { in: quitados.map((r) => r.id) } },
        data: { enFicha: false, faenaDeclarada: null },
      });
      await tx.fichaDiaria.update({ where: { id: ficha.id }, data: { corregidaEn: new Date(), motivoCorreccion: motivo } });
      await encolar(tx, {
        tipo: "ficha_diaria_recibida",
        obraId: marco.obraId,
        porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
        contratoMarcoId: marco.id,
        fichaDiariaId: ficha.id,
        fecha,
      });
      await tx.bitacora.create({
        data: {
          obraId: marco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "corregir_ficha_del_dia",
          contratoMarcoId: marco.id,
          entrada: {
            fecha,
            motivo,
            agregados: agregados.map(({ id }) => id),
            quitados: quitados.map((r) => r.asignacionId),
          },
        },
      });
    });
  } catch (error) {
    if (!(error instanceof RechazoDelDia)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/contratista/ficha?${destino}`);
}
