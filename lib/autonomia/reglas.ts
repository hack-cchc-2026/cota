// La autonomía se gana: cuando una persona aprobó varias veces seguidas la misma clase de
// propuesta sin cambiarla, el agente pregunta si puede hacerla solo y avisar después. Todo lo
// que decide si se puede, y cuándo preguntar, es código: el modelo no cuenta ni concede nada.

/** Cuántas aprobaciones seguidas, sin cambios, hacen falta para ofrecer el permiso. */
export const UMBRAL = 3;

/**
 * Lo que nunca se hace solo, aunque una persona lo pida: tiene consecuencias que no se deshacen.
 * Se compara contra cada parte de la clase (el tipo de caso y la acción).
 */
export const NUNCA_SOLO = [
  "desvinculacion",
  "termino_de_contrato",
  "amonestacion",
  "multa",
  "retencion",
  "sancion",
  "ingreso",
] as const;

/** Las únicas clases que se pueden dar: acciones reversibles, con el texto que ve la persona. */
export const CON_PERMISO = {
  "contrato_por_vencer:enviar_a_firma": {
    // Lo firma el empleador: lo decide el contratista, para su propia gente.
    decide: "contratista",
    plural: "prórrogas de contrato",
    singular: "prórroga de contrato",
    queHace: "Envío a firma el anexo de prórroga cuando el contrato de alguien vence y la faena sigue.",
  },
} as const satisfies Record<string, { decide: "mandante" | "contratista"; plural: string; singular: string; queHace: string }>;
export type ClaseConPermiso = keyof typeof CON_PERMISO;

export const claseDe = (tipo: string, accion: string) => `${tipo}:${accion}`;

/** Si se le puede dar permiso al agente para esta clase. Lo prohibido gana siempre. */
export function sePuedeDar(clase: string): clase is ClaseConPermiso {
  const partes = clase.split(":");
  if (partes.some((parte) => (NUNCA_SOLO as readonly string[]).includes(parte))) return false;
  return Object.hasOwn(CON_PERMISO, clase);
}

export type Decision = { aprobada: boolean; cambiada: boolean; porUsuarioId: string | null };

/**
 * Cuántas aprobaciones sin cambios hay seguidas, de la más nueva hacia atrás. Un rechazo o una
 * aprobación con el borrador cambiado cortan la cuenta.
 */
export function aprobacionesSeguidas(decisiones: Decision[]): Decision[] {
  const seguidas: Decision[] = [];
  for (const d of decisiones) {
    if (!d.aprobada || d.cambiada) break;
    seguidas.push(d);
  }
  return seguidas;
}

/** Se ofrece si se puede dar, no hay uno vigente y la racha desde la última decisión alcanza. */
export function debeOfrecer(clase: string, seguidas: number, vigente: boolean): boolean {
  return sePuedeDar(clase) && !vigente && seguidas >= UMBRAL;
}

const NUMEROS = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
const enPalabras = (n: number) => NUMEROS[n] ?? String(n);

/** «Me aprobaste cuatro prórrogas de contrato sin cambiar nada. ¿Quieres que…?» */
export function preguntaDeOferta(clase: ClaseConPermiso, seguidas: Decision[], usuarioId: string): string {
  const { plural } = CON_PERMISO[clase];
  const todasTuyas = seguidas.every((d) => d.porUsuarioId === usuarioId);
  const quien = todasTuyas ? "Me aprobaste" : "En esta obra me aprobaron";
  return `${quien} ${enPalabras(seguidas.length)} ${plural} seguidas sin cambiar nada. ¿Quieres que las de este tipo las envíe solo y te avise después?`;
}
