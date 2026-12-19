import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { fechaEnChile, formatearRut } from "@/lib/reglas";

const comoIso = (fecha: Date | null) => fecha?.toISOString().slice(0, 10) ?? null;
const vigente = (marco: { fechaInicio: Date | null; fechaTermino: Date | null }, dia: string) => {
  const [inicio, termino] = [comoIso(marco.fechaInicio), comoIso(marco.fechaTermino)];
  return (!inicio || dia >= inicio) && (!termino || dia <= termino);
};

/**
 * Quiénes pueden entrar hoy a una obra: los que tienen el ingreso aprobado por una persona, en
 * un contrato marco vigente ese día. Es lo que consulta el sistema de acceso de la obra.
 */
export async function habilitadosDeLaObra(ver: Alcance, obraId: string, dia: string = fechaEnChile()) {
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { ingreso: "aprobado", contratoMarco: { obraId } }] },
    orderBy: { trabajador: { nombre: "asc" } },
    select: {
      trabajador: { select: { rut: true, nombre: true } },
      contratoMarco: { select: { fechaInicio: true, fechaTermino: true, contratista: { select: { razonSocial: true } } } },
    },
  });
  return asignaciones
    .filter(({ trabajador, contratoMarco }) => trabajador.rut && vigente(contratoMarco, dia))
    .map(({ trabajador, contratoMarco }) => ({
      rut: trabajador.rut!,
      nombre: trabajador.nombre,
      empresa: contratoMarco.contratista.razonSocial,
    }));
}

export type RespuestaDeLaPuerta = {
  asignacionId: string;
  nombre: string;
  contratista: string;
  obra: string;
  entra: boolean;
  /** Por qué no entra, en una frase. Vacío cuando entra. */
  motivo: string;
};

/**
 * La pregunta de la puerta: ¿esta persona puede entrar hoy? Responde por cada obra donde está
 * cargada, dentro de lo que alcanza a ver quien pregunta. null si el RUT no es válido.
 */
export async function consultarEntrada(ver: Alcance, rutEscrito: string, dia: string = fechaEnChile()): Promise<RespuestaDeLaPuerta[] | null> {
  const rut = formatearRut(rutEscrito);
  if (!rut) return null;
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { trabajador: { rut } }] },
    orderBy: { creadaEn: "desc" },
    include: { trabajador: { select: { nombre: true } }, contratoMarco: { include: { obra: true, contratista: true } } },
  });
  return asignaciones.map((asignacion) => {
    const { contratoMarco } = asignacion;
    const motivo =
      asignacion.ingreso === "rechazado"
        ? "Su ingreso fue rechazado o retirado."
        : asignacion.ingreso === "pendiente"
          ? asignacion.veredicto === "apto"
            ? "Sus documentos están en regla, pero falta que el administrativo apruebe su ingreso."
            : "Su ingreso todavía no está aprobado: tiene documentos por corregir o en revisión."
          : !vigente(contratoMarco, dia)
            ? "El contrato de su empleador con la obra no está vigente hoy."
            : "";
    return {
      asignacionId: asignacion.id,
      nombre: asignacion.trabajador.nombre,
      contratista: contratoMarco.contratista.razonSocial,
      obra: contratoMarco.obra.nombre,
      entra: motivo === "",
      motivo,
    };
  });
}
