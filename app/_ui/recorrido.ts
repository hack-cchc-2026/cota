/**
 * El recorrido de un caso: las etapas por las que lo lleva el agente hasta cerrarlo. Cada etapa
 * sale del verbo con que empieza un paso guardado, y la actual, del estado del caso.
 */

export type Etapa = "detecte" | "prepare" | "pedi" | "recorde" | "escale" | "ejecute" | "comprobe" | "cerrado";

export const ETAPAS: { etapa: Etapa; nombre: string }[] = [
  { etapa: "detecte", nombre: "Detecté" },
  { etapa: "prepare", nombre: "Preparé el documento" },
  { etapa: "pedi", nombre: "Pedí aprobación" },
  { etapa: "recorde", nombre: "Recordé" },
  { etapa: "escale", nombre: "Escalé" },
  { etapa: "ejecute", nombre: "Ejecuté" },
  { etapa: "comprobe", nombre: "Comprobé" },
  { etapa: "cerrado", nombre: "Cerrado" },
];

const sinTildes = (texto: string) => texto.normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase();

// Del más específico al más general: «Dejé un recordatorio» no es «Dejé … propuesto».
const VERBOS: [Etapa, RegExp][] = [
  ["recorde", /^(LE |LES )?RECORDE|^DEJE UN RECORDATORIO/],
  ["escale", /^(LO |LA |LE )?ESCALE/],
  ["comprobe", /^(COMPROBE|VERIFIQUE|CONFIRME QUE)/],
  ["ejecute", /^(ENVIE|SUSPENDI|LEVANTE|EJECUTE|APLIQUE LA|REGISTRE LA)/],
  ["prepare", /^(REDACTE|REHICE|PREPARE|TE PREPARE|LE PREPARE)/],
  ["pedi", /^(PROPUSE|LE PROPUSE|PEDI|LE PEDI|DEJE .*PROPUEST)/],
  ["detecte", /^(DETECTE|REVISE|ENCONTRE)/],
];

// Los pasos que deja el código llevan una clave fija: es más seguro que el texto, que puede escribir el modelo.
const CLAVES: [string, Etapa][] = [
  ["recordar:", "recorde"],
  ["escalar:", "escale"],
  ["cierre:", "comprobe"],
];

/** La etapa de un paso, o null si el paso no marca una (un aviso, una respuesta cualquiera). */
export function etapaDe(texto: string, dePersona = false, clave?: string | null): Etapa | null {
  const porClave = clave ? CLAVES.find(([prefijo]) => clave.startsWith(prefijo))?.[1] : undefined;
  if (porClave) return porClave;
  const limpio = sinTildes(texto.trim());
  // Lo que hace una persona solo cuenta cuando aprueba: ahí se ejecuta lo propuesto.
  if (dePersona) return /\bAPROBO\b|\bREEMPLAZO\b/.test(limpio) ? "ejecute" : null;
  return VERBOS.find(([, verbo]) => verbo.test(limpio))?.[0] ?? null;
}

export type PasoDelRecorrido = { etapa: Etapa; nombre: string; cuando: Date | null; estado: "hecha" | "actual" | "pendiente" };

/**
 * Las etapas con su fecha (la primera vez que se llegó a cada una) y cuál es la actual. En un
 * caso cerrado solo quedan las etapas por las que pasó; en uno abierto se ven también las que
 * faltan, para que se lea hasta dónde lo va a llevar el agente.
 */
export function recorridoDe(caso: {
  estado: string;
  abiertoEn?: Date | null;
  cerradoEn?: Date | null;
  pasos: { cuando: Date; texto: string; dePersona?: boolean; clave?: string | null }[];
}): PasoDelRecorrido[] {
  const primera = new Map<Etapa, Date>();
  const marcar = (etapa: Etapa, cuando: Date | null | undefined) => {
    if (cuando && !primera.has(etapa)) primera.set(etapa, cuando);
  };
  marcar("detecte", caso.abiertoEn ?? caso.pasos[0]?.cuando);
  for (const paso of caso.pasos) {
    const etapa = etapaDe(paso.texto, paso.dePersona, paso.clave);
    if (etapa) marcar(etapa, paso.cuando);
  }
  const ultimo = caso.pasos.at(-1)?.cuando ?? null;
  if (caso.estado === "esperando_aprobacion") marcar("pedi", ultimo);
  if (caso.estado === "escalado") marcar("escale", ultimo);
  if (caso.estado === "cerrado") marcar("cerrado", caso.cerradoEn ?? ultimo);

  const indice = (etapa: Etapa) => ETAPAS.findIndex((e) => e.etapa === etapa);
  const masLejos = Math.max(...[...primera.keys()].map(indice));
  const cerrado = caso.estado === "cerrado";
  return ETAPAS.filter(({ etapa }) => !cerrado || primera.has(etapa)).map(({ etapa, nombre }) => {
    const i = indice(etapa);
    const estado = cerrado ? "hecha" : i === masLejos ? "actual" : primera.has(etapa) ? "hecha" : "pendiente";
    return { etapa, nombre, cuando: primera.get(etapa) ?? null, estado };
  });
}
