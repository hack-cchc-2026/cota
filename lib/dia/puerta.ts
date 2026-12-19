import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { fechaEnChile, formatearRut, normalizar } from "@/lib/reglas";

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
 * La pregunta de la puerta: ¿esta persona puede entrar hoy? Se busca por RUT o por nombre, y
 * responde por cada obra donde está cargada, dentro de lo que alcanza a ver quien pregunta.
 * null si lo escrito no sirve para buscar: un RUT que no es válido o un nombre de menos de
 * tres letras.
 */
export async function consultarEntrada(ver: Alcance, escrito: string, dia: string = fechaEnChile()): Promise<RespuestaDeLaPuerta[] | null> {
  const pareceRut = /\d/.test(escrito);
  const rut = pareceRut ? formatearRut(escrito) : null;
  const palabras = pareceRut ? [] : normalizar(escrito).split(/\s+/).filter(Boolean);
  if (pareceRut ? !rut : palabras.join("").length < 3) return null;

  const enAlcance = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, rut ? { trabajador: { rut } } : {}] },
    orderBy: { creadaEn: "desc" },
    include: { trabajador: { select: { nombre: true } }, contratoMarco: { include: { obra: true, contratista: true } } },
  });
  // El nombre se compara sin tildes ni mayúsculas, y cada palabra escrita tiene que estar.
  const asignaciones = rut
    ? enAlcance
    : enAlcance
        .filter(({ trabajador }) => {
          const nombre = normalizar(trabajador.nombre);
          return palabras.every((palabra) => nombre.includes(palabra));
        })
        .slice(0, 20);
  return asignaciones.map((asignacion) => {
    const { contratoMarco } = asignacion;
    const motivo =
      asignacion.ingreso === "rechazado"
        ? "Su ingreso fue rechazado o retirado."
        : asignacion.ingreso === "pendiente"
          ? asignacion.veredicto === "apto"
            ? "Sus documentos fueron revisados y no tienen observaciones, pero falta que el administrativo apruebe su ingreso."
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
