import { MOTIVO, type Motivo } from "./decidir";

// Lo que dice la voz, armado con plantillas. Habla como un control de obra por radio: corto,
// con «afirmativo» o «negativo» al partir y «cambio» al final, y siempre con una salida para el
// portero, nunca un «no» a secas. No supone el género de nadie, no lee el RUT y dice las horas
// como se dicen. Lo que se escribe en pantalla y en los avisos va aparte, en MOTIVO.

const ABRE = "Portería, aquí control.";
const CIERRA = "Cambio.";
const frase = (...partes: string[]) => [ABRE, ...partes, CIERRA].join(" ");

/** El motivo dicho por radio. Más suelto que el escrito, igual de general. */
export const MOTIVO_DICHO: Record<Motivo, string> = {
  falta_firma: "le falta firmar un papel",
  falta_papel: "le falta un papel para entrar",
  papel_vencido: "tiene un papel vencido",
  otra_obra: "su contrato es para otra obra",
  contrato_por_corregir: "tiene que corregir el contrato",
  papeles_no_en_regla: "no tiene los papeles en regla",
  papeles_en_revision: "sus papeles todavía están en revisión",
  falta_aprobar_ingreso: "falta que la constructora le apruebe el ingreso",
  ingreso_rechazado: "le rechazaron el ingreso",
  contrato_marco_no_vigente: "el contrato de su empresa con la obra no está vigente",
  ingreso_suspendido: "el ingreso está suspendido",
};

export const responder = {
  autorizado: (nombre: string, contratista: string, hora: string) =>
    frase(`Afirmativo, ${nombreDicho(nombre)}, de ${contratista}, puede pasar. Quedó registrado a ${horaDicha(hora)}.`),

  // Si el aviso no quedó guardado, control no dice que avisó: le pide al portero que avise él.
  noAutorizado: (nombre: string, contratista: string, motivo: Motivo, avisado = true, porque?: string) => {
    // Si lo que falta es la aprobación de la constructora, la que tiene que moverse es ella.
    const quien = motivo === "falta_aprobar_ingreso" ? "la constructora" : contratista;
    const razon = porque ? `${MOTIVO_DICHO[motivo]} porque ${porque}` : MOTIVO_DICHO[motivo];
    // Con el ingreso suspendido no hay nada que esperar en portería.
    const cierre = motivo === "ingreso_suspendido" ? "Que no pase." : "Que espere ahí.";
    return frase(
      `Negativo, ${nombreDicho(nombre)} no puede entrar: ${razon}. ${avisado ? `Ya le avisé a ${quien}.` : `No pude dejar el aviso: avísele usted a ${quien}.`} ${cierre}`,
    );
  },

  // Lo que control le dice al portero sin que pregunte, cuando se suspende o se levanta un ingreso.
  suspendido: (nombre: string, porque?: string | null) =>
    frase(
      `Atención, ${nombreDicho(nombre)} ya no puede entrar a la obra: se suspendió su ingreso${porque ? ` porque ${porque}` : ""}. Si llega, que no pase.`,
    ),

  levantado: (nombre: string) => frase(`Atención, ${nombreDicho(nombre)} ya puede entrar de nuevo: se levantó la suspensión.`),

  noRegistrado: (avisado = true) =>
    frase(
      `Negativo, ese RUT no está en la obra. No puede pasar. ${avisado ? "Ya le avisé al administrador." : "No pude dejar el aviso: avísele usted al administrador."} Que espere ahí.`,
    ),

  noEncontrado: () => frase("No me aparece nadie con ese nombre. Pídale el carnet y me dicta el RUT."),

  rutNoValido: () => frase("Ese RUT no me calza. Revíselo en el carnet y me lo repite."),

  varias: (cuantas: number, empresas: string[]) => {
    const distintas = [...new Set(empresas)];
    const de = distintas.length > 1 ? `, de ${unir(distintas)}` : "";
    return frase(`Tengo ${numeroDicho(cuantas)} con ese nombre${de}. Pídale el RUT.`);
  },

  sinDatos: () => frase("No le copié. Repítame nombre y apellido."),
};

/** Lo que suena apenas el portero suelta el botón, mientras control decide. */
export const RECIBIDO = "Recibido, un momento.";

function unir(lista: string[]): string {
  return lista.length <= 1 ? (lista[0] ?? "") : `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}`;
}

/**
 * Por radio se nombra con el primer nombre y el primer apellido: «Sergio Valdés Orellana» es
 * «Sergio Valdés», y «Rosa Elena Muñoz Tapia» es «Rosa Muñoz».
 */
export function nombreDicho(nombre: string): string {
  const partes = nombre.trim().split(/\s+/);
  if (partes.length >= 4) return `${partes[0]} ${partes[2]}`;
  if (partes.length === 3) return `${partes[0]} ${partes[1]}`;
  return partes.join(" ");
}

const UNIDADES = [
  "cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
  "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte",
  "veintiuna", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve",
];
const DECENAS: Record<number, string> = { 3: "treinta", 4: "cuarenta", 5: "cincuenta" };

/** Un número de 0 a 59 en palabras, en femenino como las horas y los minutos («una», «veintiuna»). */
export function numeroDicho(n: number): string {
  if (n < 30) return UNIDADES[n] ?? String(n);
  const decena = DECENAS[Math.floor(n / 10)];
  if (!decena) return String(n);
  return n % 10 === 0 ? decena : `${decena} y ${UNIDADES[n % 10]}`;
}

/** «9:02» se dice «las nueve y dos»; «13:30», «la una y media»; «8:00», «las ocho en punto». */
export function horaDicha(hora: string): string {
  const partes = /^(\d{1,2}):(\d{2})$/.exec(hora);
  if (!partes) return hora;
  const h24 = Number(partes[1]);
  const m = Number(partes[2]);
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  const horas = `${h === 1 ? "la" : "las"} ${numeroDicho(h)}`;
  if (m === 0) return `${horas} en punto`;
  if (m === 15) return `${horas} y cuarto`;
  if (m === 30) return `${horas} y media`;
  return `${horas} y ${numeroDicho(m)}`;
}

/** El aviso a las partes cuando alguien no pudo entrar. */
export function avisoDeIntento(datos: { hora: string; nombre: string; contratista: string; obra: string; motivo: Motivo; intento?: number }) {
  const intento = datos.intento ?? 1;
  return {
    asunto: `${datos.nombre} no pudo entrar a ${datos.obra}`,
    texto:
      intento > 1
        ? `Hoy a las ${datos.hora} ${datos.nombre}, de ${datos.contratista}, volvió a intentar entrar a ${datos.obra} (${ordinal(intento)} intento) y no pudo: ${MOTIVO[datos.motivo]}. Sigue esperando en portería.`
        : `Hoy a las ${datos.hora} ${datos.nombre}, de ${datos.contratista}, intentó entrar a ${datos.obra} y no pudo: ${MOTIVO[datos.motivo]}. Quedó esperando en portería.`,
  };
}

/** Cuando la persona que no pudo entrar finalmente entra, el mismo aviso lo dice. */
export function avisoDeEntrada(datos: { hora: string; nombre: string; obra: string }) {
  return {
    asunto: `${datos.nombre} ya entró a ${datos.obra}`,
    texto: `Hoy a las ${datos.hora} ${datos.nombre} entró a ${datos.obra}. Antes no había podido entrar; ya quedó resuelto.`,
  };
}

/** «segundo», «tercer»: para contar los intentos de entrar en el día. */
export function ordinal(n: number): string {
  return ["primer", "segundo", "tercer", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"][n - 1] ?? `${n}.º`;
}

/** El aviso al administrador cuando llega alguien que no está en el sistema. */
export function avisoDeDesconocido(datos: { hora: string; rut: string; obra: string }) {
  return {
    asunto: `Llegó a ${datos.obra} alguien que no está registrado`,
    texto: `Hoy a las ${datos.hora} llegó a la portería de ${datos.obra} una persona con RUT ${datos.rut} que no está registrada en la obra. No entró.`,
  };
}

/**
 * El porqué que se dice por radio: la primera oración del fundamento de la suspensión, que el
 * agente escribe corta y general. Si es larga, la radio dice solo que el ingreso está suspendido.
 */
export function porqueDicho(fundamento: string): string | null {
  const primera = fundamento.trim().split(/(?<=\.)\s/)[0]?.replace(/\.$/, "").trim() ?? "";
  if (!primera || primera.length > 90) return null;
  const sinPorque = primera.replace(/^porque\s+/i, "");
  return sinPorque.charAt(0).toLowerCase() + sinPorque.slice(1);
}
