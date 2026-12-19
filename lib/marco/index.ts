import { z } from "zod";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";

// Se lee con holgura: las reglas se guardaron con la versión del lector de ese momento.
const cita = { pagina: z.number().catch(1), texto: z.string().catch("") };
const Reglas = z.object({
  datos: z.array(z.object({ campo: z.string(), valor: z.string().catch(""), documentoId: z.string().optional(), ...cita })).catch([]),
  condiciones: z.array(z.object({ resumen: z.string(), documentoId: z.string().optional(), ...cita })).catch([]),
});

export const FALLAS_DEL_MARCO = {
  no_existe: "Ese contrato no existe o no lo puedes ver.",
  sin_reglas: "Todavía no hay reglas leídas que confirmar.",
  falta_comentario: "Escribe qué regla está mal leída y por qué, con al menos una frase.",
} as const;
export type FallaDelMarco = keyof typeof FALLAS_DEL_MARCO;

/**
 * Un contrato marco con las reglas que extrajo el agente y quién las confirmó. Lo ven las dos
 * partes del contrato; cada una confirma por su lado.
 */
export async function reglasDelContrato(ver: Alcance, id: string) {
  const marco = await db.contratoMarco.findFirst({
    where: { AND: [{ id }, ver.contratosMarco] },
    include: {
      obra: true,
      contratista: true,
      documentos: {
        where: { AND: [ver.documentos, { tipo: "contrato_marco" }] },
        orderBy: { creadoEn: "desc" },
        select: { id: true, nombre: true, creadoEn: true, leidoEn: true },
      },
    },
  });
  if (!marco) return null;
  const [ultimo] = marco.documentos;
  const evento = ultimo
    ? await db.evento.findFirst({
        where: { obraId: marco.obraId, tipo: "contrato_marco_recibido", datos: { path: ["documentoId"], equals: ultimo.id } },
        orderBy: { creadoEn: "desc" },
        select: { estado: true, error: true },
      })
    : null;
  // Lo que el contratista objetó de las reglas que están a la vista. El contrato ya pasó por el
  // alcance de quien mira, y las dos partes del contrato ven la objeción.
  const objeciones = await db.bitacora.findMany({
    where: { contratoMarcoId: marco.id, accion: "objetar_reglas", ...(ultimo ? { creadaEn: { gt: ultimo.creadoEn } } : {}) },
    orderBy: { creadaEn: "desc" },
    take: 10,
    select: { id: true, creadaEn: true, entrada: true, usuario: { select: { nombre: true } } },
  });
  const leidas = marco.reglas === null ? null : Reglas.safeParse(marco.reglas);
  const reglas = leidas?.success ? leidas.data : null;
  return {
    id: marco.id,
    obra: { id: marco.obraId, nombre: marco.obra.nombre },
    contratista: marco.contratista.razonSocial,
    faena: marco.faena,
    fechaInicio: marco.fechaInicio,
    fechaTermino: marco.fechaTermino,
    documentos: marco.documentos,
    /** El documento del que sale una cita cuando la regla no dice otro: el contrato más nuevo. */
    documentoId: ultimo?.id ?? null,
    leyendo: Boolean(ultimo && !ultimo.leidoEn && evento?.estado !== "fallido"),
    // El detalle técnico de la falla queda en la cola; a la pantalla solo llega que falló.
    noSePudoLeer: evento?.estado === "fallido",
    reglas,
    confirmadoPorMandanteEn: marco.reglasConfirmadasPorMandanteEn,
    confirmadoPorContratistaEn: marco.reglasConfirmadasPorContratistaEn,
    objeciones: objeciones.map((objecion) => ({
      id: objecion.id,
      cuando: objecion.creadaEn,
      quien: objecion.usuario?.nombre ?? marco.contratista.razonSocial,
      comentario: z.object({ comentario: z.string() }).safeParse(objecion.entrada).data?.comentario ?? "",
    })),
  };
}
export type ReglasDelContrato = NonNullable<Awaited<ReturnType<typeof reglasDelContrato>>>;
