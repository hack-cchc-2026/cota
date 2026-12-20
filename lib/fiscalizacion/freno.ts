// El freno del ingreso de fiscalización: quien falla muchas veces desde la misma dirección tiene
// que esperar. Vive en la memoria del servicio, sin tabla: un reinicio lo deja en cero, y con
// eso basta para que nadie pruebe códigos al azar.

export const INTENTOS = 5;
const VENTANA_MS = 15 * 60_000;

const fallos = new Map<string, number[]>();

const recientes = (direccion: string, ahora: number) => (fallos.get(direccion) ?? []).filter((momento) => ahora - momento < VENTANA_MS);

/** Si esa dirección ya gastó sus intentos y tiene que esperar. */
export function estaFrenada(direccion: string, ahora = Date.now()): boolean {
  return recientes(direccion, ahora).length >= INTENTOS;
}

/** Anota un intento fallido. Devuelve true justo cuando esa dirección queda frenada. */
export function anotarFallo(direccion: string, ahora = Date.now()): boolean {
  const suyos = [...recientes(direccion, ahora), ahora];
  fallos.set(direccion, suyos);
  // Las direcciones que ya no tienen fallos recientes no se quedan ocupando memoria.
  for (const [otra, momentos] of fallos) {
    if (momentos.every((momento) => ahora - momento >= VENTANA_MS)) fallos.delete(otra);
  }
  return suyos.length === INTENTOS;
}

/** Un ingreso correcto no borra los fallos: el freno es por dirección, no por código. */
export function direccionDe(cabeceras: Headers): string {
  return cabeceras.get("x-real-ip") ?? cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
}
