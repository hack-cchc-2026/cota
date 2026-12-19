import { avisarAcuerdoConfirmado } from "@/agente/acuerdos";
import { trasAceptarContrapropuesta } from "@/agente/mediar";
import { enviarBorradorAFirma, tieneEspacios } from "@/lib/borradores";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { sumarDias } from "@/lib/reglas";
import { PropuestaDelCaso } from "@/lib/tipos/caso";
import type { FallaDeCaso } from "./fallas";

const MOTIVO_MINIMO = 10;
const DIAS_PARA_FIRMAR = 2;

export class RechazoDeCaso extends Error {
  constructor(public falla: FallaDeCaso) {
    super(falla);
  }
}

type Usuario = Extract<Quien, { tipo: "usuario" }>;

const ladoDe = (quien: Usuario) => (quien.rol === "contratista" ? ("contratista" as const) : ("mandante" as const));

/** El caso, si quien llama lo ve, espera una decisión y esa decisión es de su lado. */
async function porDecidir(quien: Usuario, casoId: string) {
  if (!puede(quien, "decidir_caso")) throw new RechazoDeCaso("no_existe");
  const caso = await db.caso.findFirst({
    where: { AND: [{ id: casoId }, alcance(quien).casos] },
    include: { asignacion: { include: { contratoMarco: true, trabajador: { select: { nombre: true } } } } },
  });
  if (!caso) throw new RechazoDeCaso("no_existe");
  const propuesta = PropuestaDelCaso.safeParse(caso.propuesta);
  if (caso.estado !== "esperando_aprobacion" || !propuesta.success) throw new RechazoDeCaso("ya_decidido");
  if (propuesta.data.decide !== ladoDe(quien)) throw new RechazoDeCaso("no_te_toca");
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
      // Enviar a firma no resuelve el caso: queda esperando la firma del trabajador, y el agente lo
      // cierra cuando la comprueba. Si no llega, recuerda y escala como con cualquier plazo.
      const { count } = await tx.caso.updateMany({
        where: { id: caso.id, estado: "esperando_aprobacion" },
        data: documento
          ? {
              estado: "esperando_respuesta",
              plazo: new Date(`${sumarDias(ahora.toISOString().slice(0, 10), DIAS_PARA_FIRMAR)}T00:00:00Z`),
              siguientePaso: `Firma de ${caso.asignacion?.trabajador.nombre ?? "el trabajador"}; si no firma, recordatorio al contratista.`,
            }
          : { estado: "cerrado", cerradoEn: ahora, cierre: `Aprobado por ${nombre}.` },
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
            ? `${nombre} aprobó la propuesta: «${documento.nombre}» salió a firma. Firma simulada. El caso sigue abierto hasta que lo firme el trabajador.`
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
    // La constructora aceptó lo que propuso el contratista: si hay documento, el caso vuelve al
    // contratista para enviarlo a firma. También es solo código.
    if (propuesta.accion === "aceptar_contrapropuesta") await trasAceptarContrapropuesta(caso.id);
  }
}

/**
 * Una persona rechaza lo que el agente propone y escribe por qué. El motivo queda como
 * criterio de la obra, que el agente lee en sus próximas revisiones, y el caso vuelve a
 * quedar abierto para que el agente proponga otra cosa.
 *
 * El motivo lo lee solo el lado de quien rechaza. Si además escribe una contrapropuesta, esa sí
 * va para la otra parte: el agente la convierte en una propuesta nueva que decide el otro lado.
 */
export async function rechazarPropuesta(
  quien: Usuario,
  nombre: string,
  casoId: string,
  escrito: unknown,
  propone: unknown = null,
) {
  {
    const { caso } = await porDecidir(quien, casoId);
    const motivo = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
    if (motivo.length < MOTIVO_MINIMO) throw new RechazoDeCaso("falta_motivo");
    const contrapropuesta = typeof propone === "string" ? propone.trim().slice(0, 500) : "";
    if (contrapropuesta && contrapropuesta.length < MOTIVO_MINIMO) throw new RechazoDeCaso("falta_motivo");
    const lado = ladoDe(quien);
    const otro = lado === "mandante" ? "contratista" : "mandante";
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
      await tx.pasoCaso.createMany({
        data: [
          { casoId: caso.id, actor: "persona", usuarioId: quien.usuarioId, soloPara: lado,
            texto: contrapropuesta
              ? `${nombre} rechazó la propuesta: «${motivo}» Propuso a la otra parte: «${contrapropuesta}»`
              : `${nombre} rechazó la propuesta: «${motivo}»`,
          },
          {
            casoId: caso.id,
            actor: "persona",
            usuarioId: quien.usuarioId,
            soloPara: otro,
            texto: contrapropuesta
              ? `${nombre} no aceptó la propuesta y propone otra cosa: «${contrapropuesta}»`
              : `${nombre} no aceptó la propuesta.`,
          },
        ],
      });
      if (contrapropuesta) {
        await encolar(tx, {
          tipo: "mediacion",
          obraId: caso.obraId,
          porCuentaDe: { rol: lado, empresaId: quien.empresaId },
          casoId: caso.id,
          de: lado,
          clase: "contrapropuesta",
          texto: contrapropuesta,
        });
      }
      await tx.bitacora.create({
        data: {
          obraId: caso.obraId,
          actor: "persona",
          usuarioId: quien.usuarioId,
          accion: "rechazar_caso",
          contratoMarcoId: caso.contratoMarcoId,
          asignacionId: caso.asignacionId,
          entrada: { casoId: caso.id, tipo: caso.tipo, motivo, ...(contrapropuesta ? { contrapropuesta } : {}) },
        },
      });
    });
  }
}

/**
 * La constructora deja una observación para el contratista dentro de un caso. Queda como paso
 * que leen los dos, y el agente le dice al contratista qué tiene que hacer con ella.
 */
export async function observarCaso(quien: Usuario, nombre: string, casoId: string, escrito: unknown) {
  if (!puede(quien, "observar_caso")) throw new RechazoDeCaso("no_existe");
  const caso = await db.caso.findFirst({ where: { AND: [{ id: casoId }, alcance(quien).casos] } });
  if (!caso) throw new RechazoDeCaso("no_existe");
  if (caso.estado === "cerrado") throw new RechazoDeCaso("caso_cerrado");
  const texto = typeof escrito === "string" ? escrito.trim().slice(0, 500) : "";
  if (texto.length < MOTIVO_MINIMO) throw new RechazoDeCaso("falta_observacion");
  await db.$transaction(async (tx) => {
    await tx.pasoCaso.create({
      data: { casoId: caso.id, actor: "persona", usuarioId: quien.usuarioId, texto: `${nombre}, de la constructora, observó: «${texto}»` },
    });
    await encolar(tx, {
      tipo: "mediacion",
      obraId: caso.obraId,
      porCuentaDe: { rol: "mandante", empresaId: quien.empresaId },
      casoId: caso.id,
      de: "mandante",
      clase: "observacion",
      texto,
    });
    await tx.bitacora.create({
      data: {
        obraId: caso.obraId,
        actor: "persona",
        usuarioId: quien.usuarioId,
        accion: "observar_caso",
        contratoMarcoId: caso.contratoMarcoId,
        asignacionId: caso.asignacionId,
        entrada: { casoId: caso.id, tipo: caso.tipo, texto },
      },
    });
  });
}
