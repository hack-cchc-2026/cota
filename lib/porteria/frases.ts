import { MOTIVO, type Motivo } from "./decidir";

// Lo que responde la voz, armado con plantillas. Tono de radio: corto, con «cambio» al final, y
// siempre con una salida para el portero, nunca un «no» a secas.

const ABRE = "Portería, aquí control.";
const CIERRA = "Cambio.";
const frase = (...partes: string[]) => [ABRE, ...partes, CIERRA].join(" ");

export const responder = {
  autorizado: (nombre: string, contratista: string, hora: string) =>
    frase(`Autorizado. ${nombre}, de ${contratista}, puede entrar. Registré su ingreso a las ${hora}.`),

  noAutorizado: (nombre: string, contratista: string, motivo: Motivo) =>
    // Si lo que falta es la aprobación de la constructora, el que tiene que moverse es ella.
    frase(
      `${nombre} no puede entrar: ${MOTIVO[motivo]}. Ya le avisé a ${motivo === "falta_aprobar_ingreso" ? "la constructora" : contratista}. Que espere en portería.`,
    ),

  noRegistrado: () =>
    frase("Ese RUT no está registrado en esta obra. No puede entrar. Ya le avisé al administrador de la obra. Que espere en portería."),

  noEncontrado: () => frase("No tengo a nadie con ese nombre en esta obra. Pídale el RUT y me lo repite."),

  rutNoValido: () => frase("Ese RUT no me calza. Pídale el carnet y me lo repite, con el dígito verificador."),

  varias: (cuantas: number, empresas: string[]) => {
    const distintas = [...new Set(empresas)];
    const de = distintas.length > 1 ? `, de ${unir(distintas)}` : "";
    return frase(`Tengo ${cuantas} personas con ese nombre${de}. Pídale el RUT y me lo repite.`);
  },

  sinDatos: () => frase("No le entendí. Repítame nombre y apellido, o el RUT."),
};

function unir(lista: string[]): string {
  return lista.length <= 1 ? (lista[0] ?? "") : `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}`;
}

/** El aviso a las partes cuando alguien no pudo entrar. */
export function avisoDeIntento(datos: { hora: string; nombre: string; contratista: string; obra: string; motivo: Motivo }) {
  return {
    asunto: `${datos.nombre} no pudo entrar a ${datos.obra}`,
    texto: `Hoy a las ${datos.hora} ${datos.nombre}, de ${datos.contratista}, intentó entrar a ${datos.obra} y no pudo: ${MOTIVO[datos.motivo]}. Quedó esperando en portería.`,
  };
}

/** El aviso al administrador cuando llega alguien que no está en el sistema. */
export function avisoDeDesconocido(datos: { hora: string; rut: string; obra: string }) {
  return {
    asunto: `Llegó a ${datos.obra} alguien que no está registrado`,
    texto: `Hoy a las ${datos.hora} llegó a la portería de ${datos.obra} una persona con RUT ${datos.rut} que no está registrada en la obra. No entró.`,
  };
}
