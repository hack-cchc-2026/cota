import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";

const ULTIMOS = 120;

/**
 * Los últimos avisos a empresas que quien mira tiene en su alcance, del más viejo al más
 * nuevo, para leerlos como una conversación. El contratista ve solo los que recibió él; la
 * constructora ve además los que recibieron sus contratistas. Lo que va a un trabajador no
 * entra: es de su carpeta.
 *
 * Cada mensaje dice de qué conversación es: un contratista en una obra. El contratista sale
 * del contrato marco del aviso o, si no lo trae, de la empresa que lo recibió. Un aviso a la
 * constructora que no nombra un contrato marco no es de ninguna conversación.
 */
export async function mensajesDelChat(quien: Extract<Quien, { tipo: "usuario" }>) {
  const avisos = await db.aviso.findMany({
    where: { AND: [alcance(quien).avisos, { paraEmpresaId: { not: null } }] },
    orderBy: { creadoEn: "desc" },
    take: ULTIMOS,
    include: {
      obra: { select: { nombre: true } },
      paraEmpresa: { select: { id: true, tipo: true, razonSocial: true } },
      contratoMarco: { select: { contratista: { select: { id: true, razonSocial: true } } } },
    },
  });
  return avisos.reverse().map((aviso) => {
    const contratista = aviso.contratoMarco?.contratista ?? (aviso.paraEmpresa?.tipo === "contratista" ? aviso.paraEmpresa : null);
    return {
      id: aviso.id,
      tipo: aviso.tipo,
      asunto: aviso.asunto,
      texto: aviso.texto,
      creadoEn: aviso.creadoEn.toISOString(),
      obra: aviso.obra.nombre,
      para: aviso.paraEmpresa?.razonSocial ?? "",
      esParaMi: aviso.paraEmpresaId === quien.empresaId,
      contratoMarcoId: aviso.contratoMarcoId,
      conversacion: contratista ? { clave: `${contratista.id}:${aviso.obraId}`, contratista: contratista.razonSocial } : null,
    };
  });
}

export type MensajeDelChat = Awaited<ReturnType<typeof mensajesDelChat>>[number];
