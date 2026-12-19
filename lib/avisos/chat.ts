import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";

const ULTIMOS = 40;

/**
 * Los últimos avisos a empresas que quien mira tiene en su alcance, del más viejo al más
 * nuevo, para leerlos como una conversación. El contratista ve solo los que recibió él; la
 * constructora ve además los que recibieron sus contratistas. Lo que va a un trabajador no
 * entra: es de su carpeta.
 */
export async function mensajesDelChat(quien: Extract<Quien, { tipo: "usuario" }>) {
  const avisos = await db.aviso.findMany({
    where: { AND: [alcance(quien).avisos, { paraEmpresaId: { not: null } }] },
    orderBy: { creadoEn: "desc" },
    take: ULTIMOS,
    include: { obra: { select: { nombre: true } }, paraEmpresa: { select: { razonSocial: true } } },
  });
  return avisos.reverse().map((aviso) => ({
    id: aviso.id,
    tipo: aviso.tipo,
    asunto: aviso.asunto,
    texto: aviso.texto,
    creadoEn: aviso.creadoEn.toISOString(),
    obra: aviso.obra.nombre,
    para: aviso.paraEmpresa?.razonSocial ?? "",
    esParaMi: aviso.paraEmpresaId === quien.empresaId,
  }));
}

export type MensajeDelChat = Awaited<ReturnType<typeof mensajesDelChat>>[number];
