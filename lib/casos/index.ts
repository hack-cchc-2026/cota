import { db } from "@/lib/db";
import { textoDeCierre } from "./cierre";
import { alcance, type Quien } from "@/lib/permisos";
import { PropuestaDelCaso } from "@/lib/tipos/caso";
import type { EstadoCaso } from "@/prisma/generated/enums";

const SIN_CERRAR: EstadoCaso[] = ["abierto", "esperando_aprobacion", "esperando_respuesta", "escalado"];

/** El texto del caso que le corresponde a quien mira: cada rol lee el suyo y nada más. */
function textoPara(quien: Quien, caso: { textoAdministrativo: string; textoContratista: string; textoTrabajador: string | null }) {
  if (quien.tipo === "trabajador") return caso.textoTrabajador ?? "";
  return quien.rol === "contratista" ? caso.textoContratista : caso.textoAdministrativo;
}

/** A quién le toca decidir la propuesta, visto por quien mira. */
function leTocaDecidir(quien: Quien, propuesta: PropuestaDelCaso | null, estado: EstadoCaso) {
  if (!propuesta || estado !== "esperando_aprobacion" || quien.tipo !== "usuario") return false;
  return propuesta.decide === (quien.rol === "contratista" ? "contratista" : "mandante");
}

/**
 * Los casos que puede ver quien mira, con el texto de su rol y los pasos del agente. Por
 * defecto, los que siguen sin cerrar; primero los que esperan una aprobación.
 */
export async function casosDe(quien: Quien, filtro: { cerrados?: boolean; asignacionId?: string; id?: string } = {}) {
  const casos = await db.caso.findMany({
    where: {
      AND: [
        alcance(quien).casos,
        filtro.id ? { id: filtro.id } : { estado: filtro.cerrados ? "cerrado" : { in: SIN_CERRAR } },
        filtro.asignacionId ? { asignacionId: filtro.asignacionId } : {},
      ],
    },
    orderBy: { actualizadoEn: "desc" },
    take: 200,
    include: {
      pasos: { orderBy: { creadoEn: "asc" } },
      obra: { select: { nombre: true } },
      contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
      asignacion: { select: { trabajador: { select: { nombre: true } } } },
    },
  });
  const filas = casos.map((caso) => {
    const leida = PropuestaDelCaso.safeParse(caso.propuesta);
    const propuesta = leida.success ? leida.data : null;
    return {
      id: caso.id,
      tipo: caso.tipo,
      estado: caso.estado,
      titulo: caso.titulo,
      quePasa: caso.quePasa,
      consecuencia: caso.consecuencia,
      texto: textoPara(quien, caso),
      obra: caso.obra.nombre,
      contratista: caso.contratoMarco?.contratista.razonSocial ?? null,
      asignacionId: caso.asignacionId,
      trabajador: caso.asignacion?.trabajador.nombre ?? null,
      // El trabajador no ve la propuesta, las evidencias ni los pasos: solo lo que el agente le escribió.
      propuesta: quien.tipo === "trabajador" ? null : propuesta,
      puedeDecidir: leTocaDecidir(quien, propuesta, caso.estado),
      plazo: caso.plazo,
      siguientePaso: caso.siguientePaso,
      evidencias: quien.tipo === "trabajador" ? [] : caso.evidencias,
      criterioAplicado: quien.tipo === "trabajador" ? null : caso.criterioAplicado,
      // Los pasos cuentan lo que pasó entre las empresas, incluido el motivo de un rechazo: no son para él.
      pasos:
        quien.tipo === "trabajador"
          ? []
          : caso.pasos
              .filter((paso) => paso.soloPara === null || paso.soloPara === (quien.rol === "contratista" ? "contratista" : "mandante"))
              .map((paso) => ({ en: paso.creadoEn, texto: paso.texto, actor: paso.actor, clave: paso.clave })),
      abiertoEn: caso.abiertoEn,
      actualizadoEn: caso.actualizadoEn,
      cerradoEn: caso.cerradoEn,
      cierre: quien.tipo === "trabajador" ? null : textoDeCierre(caso.cierre, caso.pasos),
    };
  });
  const orden = (estado: EstadoCaso) => (estado === "esperando_aprobacion" ? 0 : estado === "escalado" ? 1 : 2);
  return filas.sort((a, b) => orden(a.estado) - orden(b.estado));
}
export type CasoVisto = Awaited<ReturnType<typeof casosDe>>[number];

/** Un caso con sus pasos, o null si no existe o quien mira no lo puede ver. */
export async function casoDe(quien: Quien, id: string): Promise<CasoVisto | null> {
  return (await casosDe(quien, { id }))[0] ?? null;
}
