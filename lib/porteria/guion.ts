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
// Mario Rojas no entra porque su contrato es de otra obra; firma el anexo, se aprueba y entra.
const MARIO = { nombre: "Mario Rojas Catalán", contratista: "Pinturas Soto" };
const HERNAN = { nombre: "Hernán Poblete Garrido", contratista: "Pinturas Soto" };
// El agente encuentra que Hernán trabajó sin contrato vigente, la constructora aprueba suspender
// su ingreso y control se lo dice al portero; después se levanta. El porqué es la primera
// oración del fundamento de la propuesta.
// Las dos formas en que el agente ha escrito ese porqué; las dos quedan grabadas.
export const SUSPENSION_DE_LA_DEMO = { ...HERNAN, porques: ["trabajó sin contrato vigente", "trabajó en la obra sin contrato vigente"] };

export function frasesDelGuion(): string[] {
  // La suspensión se dice con su porqué: va aparte, con el caso de la demo.
  const motivos = (Object.keys(MOTIVO) as Motivo[]).filter((m) => m !== "ingreso_suspendido");
  const { nombre, contratista, porques } = SUSPENSION_DE_LA_DEMO;
  return [
    RECIBIDO,
    ...motivos.map((motivo) => responder.noAutorizado(SERGIO.nombre, SERGIO.contratista, motivo)),
    ...motivos.map((motivo) => responder.noAutorizado(MARIO.nombre, MARIO.contratista, motivo)),
    responder.autorizado(MARIO.nombre, MARIO.contratista, "9:02"),
    responder.autorizado(SERGIO.nombre, SERGIO.contratista, "9:02"),
    responder.autorizado(HERNAN.nombre, HERNAN.contratista, "9:02"),
    responder.noEncontrado(),
    responder.noRegistrado(),
    responder.rutNoValido(),
    responder.sinDatos(),
    responder.varias(2, ["Pinturas Soto"]),
    ...porques.flatMap((porque) => [
      responder.suspendido(nombre, porque),
      responder.noAutorizado(nombre, contratista, "ingreso_suspendido", true, porque),
    ]),
    responder.levantado(nombre),
  ].map(textoGrabado);
}
