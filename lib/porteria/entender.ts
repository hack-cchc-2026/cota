import { formatearRut, normalizar } from "@/lib/reglas";

// Entender la pregunta del portero sin modelo: «Portería a control: ¿puede entrar Hernán
// Poblete, de Pinturas Soto?». No se adivina: si hay más de una persona posible o ninguna, se
// dice y se pide el RUT.

/** Una persona que puede llegar a la puerta: una asignación a la obra, con lo justo para reconocerla. */
export type Persona = {
  asignacionId: string;
  nombre: string;
  rut: string | null;
  contratistaId: string;
  contratista: string;
};

export type Reconocido<P extends Persona = Persona> =
  | { tipo: "una"; persona: P; rut: string | null }
  | { tipo: "varias"; personas: P[] }
  | { tipo: "ninguna"; rut: string | null }
  | { tipo: "rut_no_valido" }
  | { tipo: "sin_datos" };

// Lo que se dice por radio y no es un nombre: si no queda nada más, no se entendió a quién.
const RELLENO = new Set(
  "PORTERIA CONTROL A AL DE DEL LA LAS EL LOS PUEDE PUEDEN ENTRAR PASAR AQUI CAMBIO SE ES ESTA ESTE QUE Y UN UNA RUT CONSULTA AUTORIZADO AUTORIZADA SENOR SENORA DON DONA HOLA BUENOS DIAS TRABAJADOR MAESTRO".split(" "),
);

const SUFIJOS = new Set(["SPA", "LTDA", "LIMITADA", "SA", "EIRL", "S", "A", "Y", "CIA"]);

const palabras = (texto: string) =>
  normalizar(texto)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(" ")
    .filter(Boolean);

/** Las palabras que nombran a una empresa, sin «SpA» ni «Ltda.». */
const palabrasDeEmpresa = (razonSocial: string) => palabras(razonSocial).filter((p) => !SUFIJOS.has(p));

/**
 * El RUT dicho o escrito en la frase, ya validado. Acepta «13.765.482-2», «13765482 2» y lo
 * que suele dejar la transcripción: «13765482 guion 2», «... guion ka».
 * undefined si no hay nada parecido a un RUT; null si lo hay pero no es válido.
 */
export function leerRut(texto: string): string | null | undefined {
  const limpio = normalizar(texto)
    .replace(/\bGUION\b/g, "-")
    .replace(/\b(KA|CA)\b/g, "K");
  const encontrado = /(\d{1,2}[.\s]?\d{3}[.\s]?\d{3})\s*-?\s*([0-9K])\b/.exec(limpio);
  if (!encontrado) return /\d{6,}/.test(limpio.replace(/[.\s]/g, "")) ? null : undefined;
  return formatearRut(`${encontrado[1]}${encontrado[2]}`);
}

/** Dos palabras son la misma si son iguales o, desde cinco letras, si difieren en una sola. */
export function mismaPalabra(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  return distancia(a, b) <= 1;
}

function distancia(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j]! + 1, nueva[j - 1]! + 1, fila[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length]!;
}

/** Saca de la frase el nombre de la empresa, si está entero y seguido. Devuelve lo que queda. */
function sacarEmpresa(frase: string[], empresa: string[]): string[] | null {
  if (empresa.length === 0) return null;
  for (let i = 0; i + empresa.length <= frase.length; i++) {
    if (empresa.every((p, j) => mismaPalabra(frase[i + j]!, p))) {
      return [...frase.slice(0, i), ...frase.slice(i + empresa.length)];
    }
  }
  return null;
}

/** Cuántas palabras del nombre de la persona están en la frase, en cualquier orden. */
function coincidencias(nombre: string, frase: string[]): number {
  return palabras(nombre).filter((p) => p.length >= 2 && frase.some((f) => mismaPalabra(f, p))).length;
}

/**
 * Quién es la persona de la pregunta, entre las que pueden llegar a esta obra. Con RUT, manda
 * el RUT. Con nombre, tienen que calzar al menos dos palabras de su nombre (nombre y apellido,
 * en cualquier orden y sin tildes), o la única si su nombre tiene una. Si se nombra a la
 * empresa, desempata. Nunca elige entre dos que calzan igual.
 */
export function reconocer<P extends Persona>(texto: string, personas: P[]): Reconocido<P> {
  const rut = leerRut(texto);
  if (rut === null) return { tipo: "rut_no_valido" };
  if (rut) {
    const conRut = unaPorRut(personas.filter((p) => p.rut === rut));
    if (conRut.length === 0) return { tipo: "ninguna", rut };
    return conRut.length === 1 ? { tipo: "una", persona: conRut[0]!, rut } : { tipo: "varias", personas: conRut };
  }

  let frase = palabras(texto);
  // La empresa nombrada se quita de la frase para que «Soto» de Pinturas Soto no cuente como apellido.
  const empresas = new Map(personas.map((p) => [p.contratistaId, palabrasDeEmpresa(p.contratista)]));
  const nombradas = new Set<string>();
  for (const [id, empresa] of empresas) {
    const sin = sacarEmpresa(frase, empresa);
    if (sin) {
      nombradas.add(id);
      frase = sin;
    }
  }
  if (frase.every((p) => RELLENO.has(p))) return { tipo: "sin_datos" };

  const puntaje = personas.map((persona) => {
    const largo = palabras(persona.nombre).length;
    const calzan = coincidencias(persona.nombre, frase);
    return { persona, calzan, basta: calzan >= Math.min(2, largo) };
  });
  let posibles = puntaje.filter((p) => p.basta);
  if (posibles.length === 0) return { tipo: "ninguna", rut: null };
  const mejor = Math.max(...posibles.map((p) => p.calzan));
  posibles = posibles.filter((p) => p.calzan === mejor);
  if (nombradas.size > 0 && posibles.some((p) => nombradas.has(p.persona.contratistaId))) {
    posibles = posibles.filter((p) => nombradas.has(p.persona.contratistaId));
  }
  const unicas = unaPorRut(posibles.map((p) => p.persona));
  return unicas.length === 1 ? { tipo: "una", persona: unicas[0]!, rut: null } : { tipo: "varias", personas: unicas };
}

/** La misma persona con dos asignaciones en la obra es una sola persona en la puerta. */
function unaPorRut<P extends Persona>(personas: P[]): P[] {
  const vistas = new Set<string>();
  return personas.filter((p) => {
    const clave = p.rut ?? p.asignacionId;
    if (vistas.has(clave)) return false;
    vistas.add(clave);
    return true;
  });
}
