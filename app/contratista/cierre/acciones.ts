"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { archivosDe, descartar, Rechazo, recibirTodos } from "@/lib/documentos";
import { claveDeEnvio, encolar, yaLlego } from "@/lib/eventos";
import { esPeriodoCerrable, PAPELES_DEL_CIERRE, primerDia, RechazoDelMes } from "@/lib/mes";
import { alcance, puede } from "@/lib/permisos";
import { exigirUsuario } from "@/lib/sesion";

/**
 * El contratista entrega los papeles de un mes: el certificado F30-1 y las planillas de
 * cotizaciones y de pago. La web solo guarda y deja el evento: quien los lee y los cruza con
 * los días trabajados es el agente, después. Se pueden entregar de a uno y volver a subir.
 */
export async function enviarCierre(datos: FormData) {
  const sesion = await exigirUsuario("contratista");
  const texto = (campo: string) => {
    const valor = datos.get(campo);
    return typeof valor === "string" ? valor.trim() : "";
  };
  const destino = new URLSearchParams({ contrato: texto("contratoMarcoId"), periodo: texto("periodo") });

  try {
    await guardar(sesion.quien, texto, datos);
  } catch (error) {
    if (!(error instanceof RechazoDelMes) && !(error instanceof Rechazo)) throw error;
    destino.set("falla", error.falla);
  }
  redirect(`/contratista/cierre?${destino}`);
}

async function guardar(
  quien: Awaited<ReturnType<typeof exigirUsuario>>["quien"],
  texto: (campo: string) => string,
  datos: FormData,
) {
  if (!puede(quien, "cargar_cierre_de_mes")) throw new RechazoDelMes("no_existe");
  const envio = claveDeEnvio(datos);
  if (await yaLlego(envio)) return;
  const periodo = texto("periodo");
  if (!esPeriodoCerrable(periodo)) throw new RechazoDelMes("periodo_invalido");
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id: texto("contratoMarcoId") }, alcance(quien).contratosMarco] },
  });
  if (!marco) throw new RechazoDelMes("no_existe");

  const elegidos = PAPELES_DEL_CIERRE.flatMap((papel) =>
    archivosDe(datos, papel.campo).map((archivo) => ({ archivo, papel })),
  );
  if (elegidos.length === 0) throw new RechazoDelMes("sin_archivos");
  const subidos = await recibirTodos(
    elegidos.map(({ archivo, papel }) => ({ archivo, destino: { tipo: papel.tipo, nombre: papel.nombre } })),
  );

  await db.$transaction(async (tx) => {
    await tx.documento.createMany({
      data: subidos.map((subido) => ({
        ...subido,
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        fecha: primerDia(periodo),
        subidoPorId: quien.usuarioId,
      })),
    });
    await encolar(
      tx,
      {
        tipo: "cierre_de_mes_recibido",
        obraId: marco.obraId,
        porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
        contratoMarcoId: marco.id,
        periodo,
        documentos: subidos.map(({ id }) => id),
      },
      envio,
    );
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "subir_cierre_de_mes",
        contratoMarcoId: marco.id,
        entrada: { periodo, documentos: subidos.map(({ id, tipo, nombre }) => ({ documentoId: id, tipo, nombre })) },
      },
    });
  }).catch(async (error: unknown) => {
    // Si la base no los guardó, los archivos no se quedan sueltos en el almacén.
    await descartar(subidos);
    throw error;
  });
}
