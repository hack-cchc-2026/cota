"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { archivosDe, Rechazo, recibir } from "@/lib/documentos";
import { claveDeEnvio, encolar, yaLlego } from "@/lib/eventos";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/** El administrador sube el contrato marco. El agente extrae después sus reglas. */
export async function subirContratoMarco(contratoMarcoId: string, datos: FormData) {
  const sesion = await exigirUsuario("administrador_obra");
  const { quien } = sesion;
  try {
    if (!puede(quien, "subir_contrato_marco")) throw new Rechazo("no_existe");
    const envio = claveDeEnvio(datos);
    if (await yaLlego(envio)) redirect("/administrador");
    const marco = await db.contratoMarco.findFirst({
      where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] },
    });
    if (!marco) throw new Rechazo("no_existe");
    const [archivo] = archivosDe(datos, "contrato");
    if (!archivo) throw new Rechazo("sin_archivos");
    // Lo que se sube después del primero es un anexo o el contrato corregido: lleva su número
    // para que en las citas se distinga de cuál documento salió cada regla.
    const anteriores = await db.documento.count({ where: { contratoMarcoId: marco.id, tipo: "contrato_marco", asignacionId: null } });
    const nombre = anteriores === 0 ? "Contrato marco" : `Contrato marco, documento ${anteriores + 1}`;
    const subido = await recibir(archivo, { tipo: "contrato_marco", nombre });

    await db.$transaction(async (tx) => {
      await tx.documento.create({
        data: { ...subido, obraId: marco.obraId, contratoMarcoId: marco.id, subidoPorId: quien.usuarioId },
      });
      await encolar(
        tx,
        {
          tipo: "contrato_marco_recibido",
          obraId: marco.obraId,
          porCuentaDe: { rol: "mandante", empresaId: quien.empresaId },
          contratoMarcoId: marco.id,
          documentoId: subido.id,
        },
        envio,
      );
      await tx.bitacora.create({
        data: {
          obraId: marco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "subir_contrato_marco",
          contratoMarcoId: marco.id,
          entrada: { documentoId: subido.id },
        },
      });
    });
  } catch (error) {
    if (!(error instanceof Rechazo)) throw error;
    redirect(`/administrador/contrato-marco/${encodeURIComponent(contratoMarcoId)}?falla=${error.falla}`);
  }
  redirect("/administrador");
}
