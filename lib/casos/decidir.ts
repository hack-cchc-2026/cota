import { avisarAcuerdoConfirmado } from "@/agente/acuerdos";
import { enviarBorradorAFirma, tieneEspacios } from "@/lib/borradores";
import { db } from "@/lib/db";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { PropuestaDelCaso } from "@/lib/tipos/caso";
import type { FallaDeCaso } from "./fallas";

const MOTIVO_MINIMO = 10;

export class RechazoDeCaso extends Error {
  constructor(public falla: FallaDeCaso) {
    super(falla);
  }
}

type Usuario = Extract<Quien, { tipo: "usuario" }>;

/** El caso, si quien llama lo ve, espera una decisión y esa decisión es de su lado. */
async function porDecidir(quien: Usuario, casoId: string) {
  if (!puede(quien, "decidir_caso")) throw new RechazoDeCaso("no_existe");
  const caso = await db.caso.findFirst({
    where: { AND: [{ id: casoId }, alcance(quien).casos] },
    include: { asignacion: { include: { contratoMarco: true } } },
  });
  if (!caso) throw new RechazoDeCaso("no_existe");
  const propuesta = PropuestaDelCaso.safeParse(caso.propuesta);
  if (caso.estado !== "esperando_aprobacion" || !propuesta.success) throw new RechazoDeCaso("ya_decidido");
  const lado = quien.rol === "contratista" ? "contratista" : "mandante";
  if (propuesta.data.decide !== lado) throw new RechazoDeCaso("no_te_toca");
  return { caso, propuesta: propuesta.data };
}

/**
 * Una persona aprueba lo que el agente propone en un caso. Recién ahí se ejecuta: si la
 * propuesta es enviar a firma un borrador, se envía. Queda el paso en el caso y el caso se
 * cierra. El agente nunca llega hasta aquí solo.
 */
export async function aprobarPropuesta(quien: Usuario, nombre: string, casoId: string) {
  {
    const { caso, propuesta } = await porDecidir(quien, casoId);
    const documento =
      propuesta.accion === "enviar_a_firma" && propuesta.documentoId
        ? await db.documento.findFirst({
            where: { AND: [{ id: propuesta.documentoId, asignacionId: caso.asignacionId ?? "" }, alcance(quien).documentos] },
          })
        : null;
    if (propuesta.accion === "enviar_a_firma") {
      if (!puede(quien, "enviar_a_firma")) throw new RechazoDeCaso("no_te_toca");
      if (!documento?.texto || !caso.asignacion || documento.origen !== "redactado" || documento.enviadoAFirmaEn) {
        throw new RechazoDeCaso("no_es_borrador");
      }
      if (tieneEspacios(documento.texto)) throw new RechazoDeCaso("faltan_espacios");
    }
    const ahora = new Date();
    await db.$transaction(async (tx) => {
      // Solo decide el primero: de dos envíos a la vez, el segundo ya no lo encuentra esperando.
      const { count } = await tx.caso.updateMany({
        where: { id: caso.id, estado: "esperando_aprobacion" },
        data: { estado: "cerrado", cerradoEn: ahora, cierre: `Aprobado por ${nombre}.` },
      });
      if (count === 0) throw new RechazoDeCaso("ya_decidido");
      if (documento?.texto && caso.asignacion) {
        const enviado = await enviarBorradorAFirma(tx, {
          documento: { id: documento.id, nombre: documento.nombre, texto: documento.texto },
          asignacion: caso.asignacion,
          usuarioId: quien.usuarioId,
        });
        if (!enviado) throw new RechazoDeCaso("no_es_borrador");
      }
      if (caso.propuestaId) {
        await tx.propuesta.updateMany({
          where: { id: caso.propuestaId, estado: "pendiente" },
          data: { estado: "aprobada", decididaPorId: quien.usuarioId, decididaEn: ahora },
        });
      }
      await tx.pasoCaso.create({
        data: {
          casoId: caso.id,
          actor: "persona",
          usuarioId: quien.usuarioId,
          texto: documento
            ? `${nombre} aprobó la propuesta: «${documento.nombre}» salió a firma. Firma simulada.`
            : `${nombre} aprobó la propuesta: ${propuesta.resumen}`,
        },
      });
      await tx.bitacora.create({
        data: {
          obraId: caso.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "aprobar_caso",
          contratoMarcoId: caso.contratoMarcoId,
          asignacionId: caso.asignacionId,
          entrada: { casoId: caso.id, tipo: caso.tipo, accion: propuesta.accion },
        },
      });
    });
    // Un acuerdo confirmado se le cuenta de inmediato a la gente del contratista. Es solo
    // código, sin modelo, y el parte de la mañana lo repite si aquí no alcanzó a salir.
    if (caso.tipo === "acuerdo") await avisarAcuerdoConfirmado(caso.id);
  }
}

/**
 * Una persona rechaza lo que el agente propone y escribe por qué. El motivo queda como
 * criterio de la obra, que el agente lee en sus próximas revisiones, y el caso vuelve a
 * quedar abierto para que el agente proponga otra cosa.
 */
export async function rechazarPropuesta(quien: Usuario, nombre: string, casoId: string, escrito: unknown) {
  {
    const { caso } = await porDecidir(quien, casoId);
    const motivo = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
    if (motivo.length < MOTIVO_MINIMO) throw new RechazoDeCaso("falta_motivo");
    const ahora = new Date();
    await db.$transaction(async (tx) => {
      const { count } = await tx.caso.updateMany({
        where: { id: caso.id, estado: "esperando_aprobacion" },
        data: { estado: "abierto" },
      });
      if (count === 0) throw new RechazoDeCaso("ya_decidido");
      if (caso.propuestaId) {
        await tx.propuesta.updateMany({
          where: { id: caso.propuestaId, estado: "pendiente" },
          data: { estado: "rechazada", decididaPorId: quien.usuarioId, decididaEn: ahora, motivoDecision: motivo },
        });
      }
      await tx.correccion.create({
        data: { obraId: caso.obraId, usuarioId: quien.usuarioId, casoId: caso.id, regla: caso.tipo, motivo },
      });
      await tx.pasoCaso.create({
        data: { casoId: caso.id, actor: "persona", usuarioId: quien.usuarioId, texto: `${nombre} rechazó la propuesta: «${motivo}»` },
      });
      await tx.bitacora.create({
        data: {
          obraId: caso.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "rechazar_caso",
          contratoMarcoId: caso.contratoMarcoId,
          asignacionId: caso.asignacionId,
          entrada: { casoId: caso.id, tipo: caso.tipo, motivo },
        },
      });
    });
  }
}
