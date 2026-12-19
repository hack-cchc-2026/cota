import { leerHorario, seTrabaja } from "@/lib/reglas";
import type { ReglasDelMarco } from "@/lib/tipos";

// Si el contrato marco todavía no dice su horario, se supone la semana corriente de una obra.
const DE_LUNES_A_VIERNES = leerHorario("lunes a viernes de 8:00 a 18:00 horas");

/**
 * Si la obra abre ese día para un contrato marco, según su horario, sus fechas de inicio y
 * término y los feriados. Solo en esos días se espera la ficha del contratista y la asistencia.
 */
export function abreLaObra(reglas: Pick<ReglasDelMarco, "datos"> | null, fecha: string): boolean {
  const dato = (campo: string) => reglas?.datos.find((d) => d.campo === campo);
  const escrito = dato("horario_obra");
  const horario = escrito ? leerHorario(escrito.texto) : null;
  return seTrabaja(fecha, {
    horario: horario && horario.dias.size > 0 ? horario : DE_LUNES_A_VIERNES,
    desde: dato("fecha_inicio")?.valor || undefined,
    hasta: dato("fecha_termino")?.valor || undefined,
  });
}
