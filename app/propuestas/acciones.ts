"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";
import type { TipoPropuesta } from "@/prisma/generated/enums";
import type { Falla } from "./fallas";

const SANCIONES: TipoPropuesta[] = ["amonestacion", "multa", "retencion"];
// La columna es un entero de 32 bits.
const MONTO_MAXIMO = 2_000_000_000;
const MOTIVO_MINIMO = 15;
const BITACORA = { aprobada: "aprobar_sancion", rechazada: "rechazar_sancion" } as const;
const APROBADA: Partial<Record<TipoPropuesta, string>> = {
  amonestacion: "una amonestación",
  multa: "una multa",
  retencion: "una retención del estado de pago",
};
const pesos = (monto: number) => `$${monto.toLocaleString("es-CL")}`;

/** A dónde vuelve la persona: la dirección que manda el formulario, si es de la plataforma. */
function volverA(datos: FormData): string {
  const volver = datos.get("volver");
  return typeof volver === "string" && /^\/(?!\/)/.test(volver) ? volver : "/administrador";
}

/**
 * El administrador de obra aprueba o rechaza una amonestación, una multa o una retención que
 * propuso el agente. La decisión queda en la propuesta, con quién la tomó y por qué, y en la
 * bitácora. El contratista ve la propuesta recién cuando queda aprobada.
 */
export async function decidirSancion(propuestaId: string, decision: "aprobada" | "rechazada", datos: FormData) {
  const { quien } = await exigirUsuario("administrador_obra");
  const destino = volverA(datos);
  const falla = await guardar(quien, propuestaId, decision, datos);
  if (falla) redirect(`${destino}${destino.includes("?") ? "&" : "?"}falla=${falla}`);
  redirect(destino);
}

async function guardar(
  quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"],
  propuestaId: string,
  decision: "aprobada" | "rechazada",
  datos: FormData,
): Promise<Falla | null> {
  if (!puede(quien, "decidir_sancion")) return "no_se_puede";
  const propuesta = await db.propuesta.findFirst({
    where: {
      AND: [{ id: propuestaId, tipo: { in: SANCIONES }, estado: "pendiente" }, alcance(quien).propuestas],
    },
    include: { contratoMarco: true },
  });
  if (!propuesta) return "no_se_puede";
  const escrito = datos.get("motivo");
  const motivo = typeof escrito === "string" ? escrito.trim() : "";
  if (decision === "rechazada" && motivo.length < MOTIVO_MINIMO) return "falta_motivo";

  // Quien aprueba puede aplicar otro monto que el que calculó el agente, y escribe por qué.
  const escritoMonto = datos.get("monto");
  let monto = propuesta.monto;
  if (decision === "aprobada" && propuesta.monto != null && typeof escritoMonto === "string" && escritoMonto.trim()) {
    const digitos = escritoMonto.replace(/[.$\s]/g, "");
    const pedido = /^\d{1,10}$/.test(digitos) ? Number(digitos) : 0;
    if (pedido <= 0 || pedido > MONTO_MAXIMO) return "monto_invalido";
    monto = pedido;
  }
  const cambioElMonto = monto !== propuesta.monto;
  if (cambioElMonto && motivo.length < MOTIVO_MINIMO) return "falta_motivo_del_monto";

  // Solo se decide una propuesta que sigue pendiente: si otra persona se adelantó, no se pisa.
  const decididas = await db.$transaction(async (tx) => {
    const { count } = await tx.propuesta.updateMany({
      where: { id: propuesta.id, estado: "pendiente" },
      data: { estado: decision, monto, decididaPorId: quien.usuarioId, decididaEn: new Date(), motivoDecision: motivo || null },
    });
    if (count === 0) return 0;
    await tx.bitacora.create({
      data: {
        obraId: propuesta.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: BITACORA[decision],
        contratoMarcoId: propuesta.contratoMarcoId,
        asignacionId: propuesta.asignacionId,
        entrada: {
          propuestaId: propuesta.id,
          tipo: propuesta.tipo,
          monto,
          ...(cambioElMonto ? { montoPropuesto: propuesta.monto } : {}),
          ...(motivo ? { motivo } : {}),
        },
      },
    });
    // El contratista se entera recién ahora, con el fundamento. Una propuesta rechazada no se le muestra.
    if (decision === "aprobada" && propuesta.contratoMarco) {
      await tx.aviso.create({
        data: {
          tipo: "aviso",
          obraId: propuesta.obraId,
          contratoMarcoId: propuesta.contratoMarcoId,
          asignacionId: propuesta.asignacionId,
          paraEmpresaId: propuesta.contratoMarco.contratistaId,
          asunto: `La constructora aprobó ${APROBADA[propuesta.tipo] ?? "una sanción"}${monto ? ` por ${pesos(monto)}` : ""}`,
          texto: `${propuesta.fundamento}${motivo ? `\n\nLo que escribió quien la aprobó: ${motivo}` : ""}`,
          clave: `sancion:${propuesta.id}`,
        },
      });
    }
    return count;
  });
  return decididas === 0 ? "no_se_puede" : null;
}
