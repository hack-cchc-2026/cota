/** Cómo se ve cada estado de una meta: el de su avance mientras está activa, o cómo terminó. */
export const ESTADO_DE_META = {
  en_camino: { nombre: "En camino", punto: "bg-bien" },
  en_riesgo: { nombre: "Con atrasos", punto: "bg-ojo" },
  no_alcanza: { nombre: "No alcanza completa", punto: "bg-mal" },
  cumplida: { nombre: "Cumplida", punto: "bg-bien" },
  vencida: { nombre: "Pasó la fecha", punto: "bg-texto-tenue" },
  incompleta: { nombre: "Entraron menos", punto: "bg-texto-tenue" },
  retirada: { nombre: "Retirada", punto: "bg-texto-tenue" },
  activa: { nombre: "Activa", punto: "bg-bien" },
} as const;

export const ESTADO_DE_PERSONA = {
  lista: { nombre: "Lista", punto: "bg-bien" },
  en_plazo: { nombre: "En plazo", punto: "bg-texto-tenue" },
  atrasada: { nombre: "Atrasada", punto: "bg-ojo" },
  no_llega: { nombre: "No llega", punto: "bg-mal" },
} as const;

export const QUIEN_ENTREGA = {
  contratista: "Tú",
  trabajador: "El trabajador",
  constructora: "La constructora",
  agente: "El agente",
} as const;
