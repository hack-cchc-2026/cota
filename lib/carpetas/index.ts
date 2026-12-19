import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { archivosDe, descartar, MAXIMO_POR_CARPETA, Rechazo, recibirTodos } from "@/lib/documentos";
import { claveDeEnvio, encolar, yaLlego } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { archivosDelZip, esZip } from "./zip";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

/**
 * El contratista sube de una vez muchos archivos mezclados, sin decir qué es cada uno ni de
 * quién. Se guardan tal cual, sin trabajador, y queda un solo evento para que el agente los
 * ordene. Devuelve el id de la carpeta, o null si ese mismo envío ya había llegado.
 */
export async function recibirCarpeta(quien: Usuario, contratoMarcoId: string, datos: FormData): Promise<string | null> {
  if (!puede(quien, "subir_carpeta")) throw new Rechazo("no_existe");
  const envio = claveDeEnvio(datos);
  if (await yaLlego(envio)) return null;
  const marco = await db.contratoMarco.findFirst({ where: { AND: [{ id: contratoMarcoId }, alcance(quien).contratosMarco] } });
  if (!marco) throw new Rechazo("no_existe");

  // Un .zip se abre y sus archivos entran como si los hubieran soltado sueltos.
  const archivos = (
    await Promise.all(
      archivosDe(datos, "archivos").map(async (archivo) => (esZip(archivo) ? archivosDelZip(Buffer.from(await archivo.arrayBuffer())) : [archivo])),
    )
  ).flat();
  if (archivos.length === 0) throw new Rechazo("sin_archivos");
  if (archivos.length > MAXIMO_POR_CARPETA) throw new Rechazo("muchos_archivos");
  // El nombre del archivo es lo único que se sabe de él: se guarda para que la persona lo reconozca.
  const subidos = await recibirTodos(
    archivos.map((archivo) => ({ archivo, destino: { tipo: "otro" as const, nombre: archivo.name.slice(0, 200) } })),
  );

  const carpetaId = randomUUID();
  await db
    .$transaction(async (tx) => {
      const evento = await encolar(
        tx,
        {
          tipo: "carpeta_recibida",
          obraId: marco.obraId,
          porCuentaDe: { rol: "contratista", empresaId: marco.contratistaId },
          contratoMarcoId: marco.id,
          carpetaId,
        },
        envio,
      );
      await tx.carpeta.create({
        data: { id: carpetaId, obraId: marco.obraId, contratoMarcoId: marco.id, subidaPorId: quien.usuarioId, eventoId: evento.id },
      });
      await tx.documento.createMany({
        data: subidos.map((subido) => ({
          ...subido,
          obraId: marco.obraId,
          contratoMarcoId: marco.id,
          carpetaId,
          subidoPorId: quien.usuarioId,
        })),
      });
      await tx.bitacora.create({
        data: {
          obraId: marco.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "subir_carpeta",
          contratoMarcoId: marco.id,
          entrada: { carpetaId, archivos: subidos.length },
        },
      });
    })
    .catch(async (error: unknown) => {
      await descartar(subidos);
      throw error;
    });
  return carpetaId;
}

/**
 * Las carpetas que puede ver quien mira, de la más nueva a la más antigua, con sus archivos.
 * `fallo` dice que el agente no pudo ordenarla: el evento terminó mal y ya no se reintenta solo.
 */
export async function carpetasDe(quien: Quien, filtro: { id?: string } = {}) {
  const ver = alcance(quien);
  const carpetas = await db.carpeta.findMany({
    where: { AND: [ver.carpetas, filtro.id ? { id: filtro.id } : {}] },
    orderBy: { creadaEn: "desc" },
    take: 20,
    include: {
      contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
      documentos: {
        where: ver.documentos,
        orderBy: { nombre: "asc" },
        select: {
          id: true,
          nombre: true,
          tipo: true,
          papel: true,
          mime: true,
          asignacionId: true,
          clasificacion: true,
          leidoEn: true,
          asignacion: { select: { trabajador: { select: { nombre: true, rut: true } } } },
        },
      },
    },
  });
  const eventos = await db.evento.findMany({
    where: { id: { in: carpetas.flatMap(({ eventoId }) => (eventoId ? [eventoId] : [])) } },
    select: { id: true, estado: true },
  });
  const fallidos = new Set(eventos.filter(({ estado }) => estado === "fallido" || estado === "tope_de_vueltas").map(({ id }) => id));
  return carpetas.map((carpeta) => ({
    ...carpeta,
    fallo: carpeta.estado === "recibida" && carpeta.eventoId !== null && fallidos.has(carpeta.eventoId),
  }));
}
export type CarpetaVista = Awaited<ReturnType<typeof carpetasDe>>[number];
