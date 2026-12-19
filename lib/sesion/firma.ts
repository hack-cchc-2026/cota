import { createHmac, timingSafeEqual } from "node:crypto";

function secreto(): string {
  const valor = process.env["SESSION_SECRET"];
  if (valor) return valor;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta SESSION_SECRET. Sin ella cualquiera podría armar una sesión.");
  }
  return "solo-para-desarrollo-local";
}

// El prefijo separa los usos: una firma hecha para una cosa no sirve para otra.
const hmac = (uso: string, texto: string) =>
  createHmac("sha256", secreto()).update(`${uso}:${texto}`).digest("base64url");

/** Devuelve los datos con su firma, para guardarlos en una cookie. */
export function firmar(datos: object): string {
  const cuerpo = Buffer.from(JSON.stringify(datos)).toString("base64url");
  return `${cuerpo}.${hmac("sesion", cuerpo)}`;
}

/** Devuelve los datos si la firma es nuestra; si no, null. */
export function verificar(valor: string): unknown {
  const [cuerpo, firma, ...resto] = valor.split(".");
  if (!cuerpo || !firma || resto.length > 0) return null;
  const esperada = Buffer.from(hmac("sesion", cuerpo));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  try {
    return JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

/**
 * Lo que la sesión de un trabajador guarda de su enlace, sin guardar el enlace: si su empleador
 * le crea un enlace nuevo, las sesiones abiertas con el anterior dejan de valer.
 */
export function huellaDeEnlace(enlace: string): string {
  return hmac("sesion-de-enlace", enlace).slice(0, 16);
}

/**
 * La clave con que el sistema de asistencia de una obra manda sus marcas. Sale del secreto y
 * del momento en que se conectó: no se guarda, y desconectar y volver a conectar la cambia.
 */
export function claveDeAsistencia(obraId: string, conectadaEn: Date): string {
  return hmac("asistencia", `${obraId}:${conectadaEn.toISOString()}`);
}

/** Compara dos claves sin que el tiempo de respuesta delate cuánto se parecen. */
export function mismaClave(esperada: string, recibida: string): boolean {
  const [a, b] = [Buffer.from(esperada), Buffer.from(recibida)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Código del enlace personal de un trabajador: no se puede adivinar sin el secreto. */
export function codigoDeEnlace(trabajadorId: string): string {
  return hmac("enlace", trabajadorId).slice(0, 24);
}
