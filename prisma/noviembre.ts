import type { db as Base } from "@/lib/db";

// La asistencia de noviembre de 2026 de Pinturas Soto en Torre B, para que el cierre de mes
// tenga contra qué cruzar las planillas. Son los días de contenido/obra/situaciones/02:
// Jorge Muñoz desde el 2, Carlos Fuentes desde el 9 y Hernán Poblete desde el 16.
const DESDE = [
  { asignacionId: "asignacion-02", desde: 2, entrada: "07:48", salida: "17:34" },
  { asignacionId: "asignacion-01", desde: 9, entrada: "07:53", salida: "17:41" },
  { asignacionId: "asignacion-04", desde: 16, entrada: "07:56", salida: "17:32" },
];
const FAENA = "Pintura interior y exterior";

export async function cargarNoviembre(db: typeof Base) {
  const asignaciones = await db.asignacion.findMany({
    where: { id: { in: DESDE.map((d) => d.asignacionId) } },
    include: { trabajador: true },
  });
  for (let numero = 2; numero <= 30; numero++) {
    const fecha = new Date(Date.UTC(2026, 10, numero));
    // La obra trabaja de lunes a viernes.
    if (fecha.getUTCDay() === 0 || fecha.getUTCDay() === 6) continue;
    const dia = fecha.toISOString().slice(0, 10);
    const presentes = DESDE.filter((d) => d.desde <= numero);
    const ficha = await db.fichaDiaria.create({
      data: {
        contratoMarcoId: "marco-pintura",
        fecha,
        cerradaEn: new Date(`${dia}T09:10:00-03:00`),
        cerradaPorId: "contratista",
      },
    });
    await db.registroDia.createMany({
      data: presentes.flatMap(({ asignacionId, entrada, salida }) => {
        const asignacion = asignaciones.find((a) => a.id === asignacionId);
        if (!asignacion?.trabajador.rut) return [];
        return {
          obraId: "torre-b",
          fecha,
          rut: asignacion.trabajador.rut,
          nombre: asignacion.trabajador.nombre,
          asignacionId,
          enFicha: true,
          fichaDiariaId: ficha.id,
          faenaDeclarada: FAENA,
          enAsistencia: true,
          horaEntrada: entrada,
          horaSalida: salida,
        };
      }),
    });
  }
}
