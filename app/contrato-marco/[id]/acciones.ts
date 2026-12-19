"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import type { FallaDelMarco } from "@/lib/marco";
import { exigirUsuario } from "@/lib/sesion";

/**
 * Una parte confirma las reglas que el agente extrajo del contrato marco. Cada parte confirma
 * por la suya: la constructora no confirma por el contratista ni al revés. Si se sube otro
 * contrato, el agente borra las dos confirmaciones y se confirma de nuevo.
 */
export async function confirmarReglas(contratoMarcoId: string) {
  const { quien } = await exigirUsuario("administrador_obra", "contratista");
  const destino = `/contrato-marco/${encodeURIComponent(contratoMarcoId)}`;
  if (!puede(quien, "confirmar_reglas")) redirect(`${destino}?falla=no_existe`);
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] },
  });
  if (!marco) redirect(`${destino}?falla=no_existe`);
  if (marco.reglas === null) redirect(`${destino}?falla=sin_reglas`);

  const campo = quien.rol === "contratista" ? "reglasConfirmadasPorContratistaEn" : "reglasConfirmadasPorMandanteEn";
  // Solo la primera confirmación de cada parte queda anotada.
  const { count } = await db.contratoMarco.updateMany({
    where: { id: marco.id, [campo]: null },
    data: { [campo]: new Date() },
  });
  if (count > 0) {
    await db.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "confirmar_reglas",
        contratoMarcoId: marco.id,
        entrada: { parte: quien.rol === "contratista" ? "contratista" : "mandante" },
      },
    });
  }
  redirect(destino);
}

const COMENTARIO_MINIMO = 10;

/**
 * El contratista no está de acuerdo con cómo quedó leída una regla. No cambia nada por sí
 * solo: le llega a la constructora, que sube el anexo o el contrato correcto si corresponde.
 */
export async function objetarReglas(contratoMarcoId: string, datos: FormData) {
  const { quien } = await exigirUsuario("contratista");
  const destino = `/contrato-marco/${encodeURIComponent(contratoMarcoId)}`;
  const falla = (codigo: FallaDelMarco) => redirect(`${destino}?falla=${codigo}`);
  if (!puede(quien, "confirmar_reglas")) falla("no_existe");
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] },
    include: { obra: true, contratista: true },
  });
  if (!marco) return falla("no_existe");
  if (marco.reglas === null) falla("sin_reglas");
  const escrito = datos.get("comentario");
  const comentario = typeof escrito === "string" ? escrito.trim().slice(0, 1000) : "";
  if (comentario.length < COMENTARIO_MINIMO) falla("falta_comentario");

  await db.$transaction([
    db.aviso.create({
      data: {
        tipo: "escalamiento",
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        paraEmpresaId: marco.obra.mandanteId,
        asunto: `${marco.contratista.razonSocial} no está de acuerdo con una regla del contrato marco`,
        texto: `${marco.contratista.razonSocial} revisó las reglas que el agente leyó del contrato marco y dice: «${comentario}»\n\nSi tiene razón, suba el anexo o el contrato correcto: el agente lee las reglas de nuevo y revisa otra vez a los trabajadores que cambian.`,
      },
    }),
    db.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "objetar_reglas",
        contratoMarcoId: marco.id,
        entrada: { comentario },
      },
    }),
  ]);
  redirect(destino);
}
