import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";

/**
 * Los criterios de una obra: cada vez que una persona cambió un veredicto, o rechazó lo que el
 * agente proponía en un caso, y escribió por qué.
 * El agente recibe los vigentes como contexto cuando revisa a la gente de ese contratista.
 */
export async function criteriosDeLaObra(ver: Alcance) {
  const correcciones = await db.correccion.findMany({
    where: ver.correcciones,
    orderBy: { creadaEn: "desc" },
    take: 200,
    include: {
      obra: { select: { nombre: true } },
      usuario: { select: { nombre: true } },
      caso: { select: { id: true, titulo: true, contratoMarco: { select: { contratista: { select: { razonSocial: true } } } } } },
      asignacion: {
        select: {
          id: true,
          trabajador: { select: { nombre: true } },
          contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
        },
      },
    },
  });
  const filas = correcciones.map((c) => ({
    id: c.id,
    obra: c.obra.nombre,
    contratista:
      c.asignacion?.contratoMarco.contratista.razonSocial ?? c.caso?.contratoMarco?.contratista.razonSocial ?? null,
    asignacionId: c.asignacion?.id ?? null,
    trabajador: c.asignacion?.trabajador.nombre ?? null,
    caso: c.caso ? { id: c.caso.id, titulo: c.caso.titulo } : null,
    quien: c.usuario.nombre,
    estadoAnterior: c.estadoAnterior,
    estadoNuevo: c.estadoNuevo,
    // De dónde salió el criterio: null si fue un veredicto corregido, el tipo de caso o «carpeta».
    regla: c.regla,
    motivo: c.motivo,
    creadaEn: c.creadaEn,
    retiradaEn: c.retiradaEn,
  }));
  return { vigentes: filas.filter((c) => !c.retiradaEn), retirados: filas.filter((c) => c.retiradaEn) };
}
export type Criterio = Awaited<ReturnType<typeof criteriosDeLaObra>>["vigentes"][number];
