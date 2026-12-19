// Cómo quedó una persona en un día, a partir de lo que declaró el contratista y de lo que
// marcó la asistencia. No decide nada: los problemas los pone el agente, como hallazgos.

export type EstadoDelDia =
  | "sin_ingreso" // marcó y su ingreso a la obra no está aprobado, lo haya declarado o no el contratista
  | "calza" // está en la ficha y marcó
  | "solo_en_ficha" // el contratista dice que vino y no hay marca
  | "solo_en_asistencia" // marcó y el contratista no la declaró
  | "esperando_asistencia" // está en la ficha y todavía no se sube la asistencia
  | "esperando_ficha" // marcó y el contratista todavía no cierra su ficha
  | "no_vino";

export type RegistroParaCruzar = { enFicha: boolean; enAsistencia: boolean; habilitado?: boolean };

/**
 * `hayFicha` es que el contratista de esa persona ya cerró su ficha; `hayAsistencia`, que ya
 * se leyó alguna hoja de ese día. Sin el otro lado todavía no se puede decir que algo no calza.
 */
export function estadoDelDia(
  registro: RegistroParaCruzar | null,
  { hayFicha, hayAsistencia }: { hayFicha: boolean; hayAsistencia: boolean },
): EstadoDelDia {
  const enFicha = registro?.enFicha ?? false;
  const enAsistencia = registro?.enAsistencia ?? false;
  if (enAsistencia && registro?.habilitado === false) return "sin_ingreso";
  if (enFicha && enAsistencia) return "calza";
  if (enFicha) return hayAsistencia ? "solo_en_ficha" : "esperando_asistencia";
  if (enAsistencia) return hayFicha ? "solo_en_asistencia" : "esperando_ficha";
  return "no_vino";
}

export const NOMBRE_DE_ESTADO_DEL_DIA: Record<EstadoDelDia, string> = {
  sin_ingreso: "Marcó sin ingreso aprobado",
  calza: "Calza",
  solo_en_ficha: "En la ficha, sin marca",
  solo_en_asistencia: "Marcó y no está en la ficha",
  esperando_asistencia: "Falta la asistencia",
  esperando_ficha: "Falta la ficha del contratista",
  no_vino: "No vino",
};

export type ResumenDelDia = { personas: number; calzan: number; noCalzan: number; esperando: number };

export function resumirDia(estados: EstadoDelDia[]): ResumenDelDia {
  const cuantos = (...buscados: EstadoDelDia[]) => estados.filter((estado) => buscados.includes(estado)).length;
  return {
    personas: estados.length - cuantos("no_vino"),
    calzan: cuantos("calza"),
    noCalzan: cuantos("sin_ingreso", "solo_en_ficha", "solo_en_asistencia"),
    esperando: cuantos("esperando_asistencia", "esperando_ficha"),
  };
}
