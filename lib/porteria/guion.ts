import { normalizar } from "@/lib/reglas/texto";
import type { Motivo } from "./decidir";
import { MOTIVO } from "./decidir";
import { responder } from "./frases";

// Las frases del guion de la demo, grabadas de antemano para que la portería suene sin internet.
// Con `pnpm demo:voces` se graban en public/porteria/guion/.

/**
 * Con qué se busca el audio grabado de una respuesta. La hora no cuenta: el audio grabado de
 * «autorizado» no la dice, y la pantalla la muestra.
 */
export const claveDeAudio = (texto: string) =>
  normalizar(texto)
    .replace(/ A LAS \d{1,2}:\d{2}/, "")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();

/** Lo que se graba: la respuesta tal cual, salvo la hora del ingreso. */
export const textoGrabado = (texto: string) => texto.replace(/ a las \d{1,2}:\d{2}/, "");

const HERNAN = { nombre: "Hernán Poblete Garrido", contratista: "Pinturas Soto" };

export function frasesDelGuion(): string[] {
  const motivos = Object.keys(MOTIVO) as Motivo[];
  return [
    ...motivos.map((motivo) => responder.noAutorizado(HERNAN.nombre, HERNAN.contratista, motivo)),
    responder.autorizado(HERNAN.nombre, HERNAN.contratista, "9:02"),
    responder.noEncontrado(),
    responder.noRegistrado(),
    responder.rutNoValido(),
    responder.sinDatos(),
    responder.varias(2, ["Pinturas Soto"]),
  ].map(textoGrabado);
}
