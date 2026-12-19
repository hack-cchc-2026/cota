import { normalizar } from "@/lib/reglas/texto";
import type { Motivo } from "./decidir";
import { MOTIVO } from "./decidir";
import { RECIBIDO, responder } from "./frases";

// Las frases del guion de la demo, grabadas de antemano para que la portería suene sin internet.
// Con `pnpm demo:voces` se graban en public/porteria/guion/.

/** Lo que se graba: la respuesta tal cual, salvo la hora del ingreso, que la pantalla muestra. */
export const textoGrabado = (texto: string) => texto.replace(/(Quedó registrado) a las? [^.]+\./, "$1.");

/** Con qué se busca el audio grabado de una respuesta: el texto grabado, sin tildes ni signos. */
export const claveDeAudio = (texto: string) =>
  normalizar(textoGrabado(texto))
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

// Sergio Valdés no entra porque a su contrato le falta su firma; Pinturas Soto sube el firmado
// (docs/demo/porteria/), el administrativo aprueba el ingreso y entra.
const SERGIO = { nombre: "Sergio Valdés Orellana", contratista: "Pinturas Soto" };
const HERNAN = { nombre: "Hernán Poblete Garrido", contratista: "Pinturas Soto" };

export function frasesDelGuion(): string[] {
  const motivos = Object.keys(MOTIVO) as Motivo[];
  return [
    RECIBIDO,
    ...motivos.map((motivo) => responder.noAutorizado(SERGIO.nombre, SERGIO.contratista, motivo)),
    responder.autorizado(SERGIO.nombre, SERGIO.contratista, "9:02"),
    responder.autorizado(HERNAN.nombre, HERNAN.contratista, "9:02"),
    responder.noEncontrado(),
    responder.noRegistrado(),
    responder.rutNoValido(),
    responder.sinDatos(),
    responder.varias(2, ["Pinturas Soto"]),
  ].map(textoGrabado);
}
