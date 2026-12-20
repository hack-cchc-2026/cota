// Si alguien entra a la obra. Sin modelo y sin cola: lo que dice la base en este momento.
// Entra solo quien tiene una asignación vigente en esta obra, con veredicto apto e ingreso
// aprobado por una persona.

export type EstadoEnLaObra = {
  veredicto: "apto" | "observado" | "no_apto" | null;
  ingreso: "pendiente" | "aprobado" | "rechazado";
  /** AAAA-MM-DD del contrato marco de su empleador con la obra. */
  inicioMarco: string | null;
  terminoMarco: string | null;
  /** Reglas de los hallazgos abiertos de su asignación, para decir el motivo en general. */
  reglasAbiertas: string[];
  /** Una suspensión del ingreso aprobada y no levantada, con su porqué dicho en corto, si lo hay. */
  suspension?: { porque: string | null } | null;
};

export type Motivo =
  | "falta_firma"
  | "falta_papel"
  | "papel_vencido"
  | "otra_obra"
  | "contrato_por_corregir"
  | "papeles_no_en_regla"
  | "papeles_en_revision"
  | "falta_aprobar_ingreso"
  | "ingreso_rechazado"
  | "contrato_marco_no_vigente"
  | "ingreso_suspendido";

export type Decision = { entra: true } | { entra: false; motivo: Motivo; porque?: string };

/** Lo que oye el portero: general, sin datos personales ni detalle del contrato. */
export const MOTIVO: Record<Motivo, string> = {
  falta_firma: "le falta un papel firmado",
  falta_papel: "le falta un papel de ingreso",
  papel_vencido: "tiene un papel vencido",
  otra_obra: "su contrato no es para esta obra",
  contrato_por_corregir: "su contrato tiene algo por corregir",
  papeles_no_en_regla: "sus papeles no están en regla",
  papeles_en_revision: "sus papeles todavía están en revisión",
  falta_aprobar_ingreso: "falta que la constructora apruebe su ingreso",
  ingreso_rechazado: "su ingreso fue rechazado",
  contrato_marco_no_vigente: "el contrato de su empresa con la obra no está vigente hoy",
  ingreso_suspendido: "su ingreso está suspendido",
};

// De las reglas de cruce al motivo general. La primera que aparezca en este orden es la que se dice.
const POR_REGLA: [RegExp, Motivo][] = [
  [/firma/, "falta_firma"],
  [/lugar|obra|traslado/, "otra_obra"],
  [/vigente|vencid|altura/, "papel_vencido"],
  [/legajo|papel|falta/, "falta_papel"],
];

export function decidirEntrada(estado: EstadoEnLaObra, dia: string): Decision {
  // Una suspensión aprobada manda sobre todo lo demás, aunque los papeles estén en regla.
  if (estado.suspension) {
    return { entra: false, motivo: "ingreso_suspendido", ...(estado.suspension.porque ? { porque: estado.suspension.porque } : {}) };
  }
  if (estado.ingreso === "rechazado") return { entra: false, motivo: "ingreso_rechazado" };
  const vigente =
    (!estado.inicioMarco || dia >= estado.inicioMarco) && (!estado.terminoMarco || dia <= estado.terminoMarco);
  if (!vigente) return { entra: false, motivo: "contrato_marco_no_vigente" };
  if (estado.veredicto === "apto") {
    return estado.ingreso === "aprobado" ? { entra: true } : { entra: false, motivo: "falta_aprobar_ingreso" };
  }
  if (estado.veredicto === null) return { entra: false, motivo: "papeles_en_revision" };
  for (const [patron, motivo] of POR_REGLA) {
    if (estado.reglasAbiertas.some((regla) => patron.test(regla))) return { entra: false, motivo };
  }
  return { entra: false, motivo: estado.veredicto === "observado" ? "contrato_por_corregir" : "papeles_no_en_regla" };
}

/** Con dos asignaciones en la misma obra, basta una que lo deje entrar. Si ninguna, la primera dice por qué. */
export function decidirEntreVarias(estados: EstadoEnLaObra[], dia: string): Decision {
  const decisiones = estados.map((estado) => decidirEntrada(estado, dia));
  return decisiones.find((d) => d.entra) ?? decisiones[0] ?? { entra: false, motivo: "papeles_en_revision" };
}
