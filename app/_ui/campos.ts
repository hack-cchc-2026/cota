import { fechaConAno } from "@/lib/reglas/fechas";
import { normalizar } from "@/lib/reglas/texto";

// Un borrador del agente trae líneas en blanco («__________») donde no sabe el dato. Cada una se
// vuelve un campo con nombre, según lo que dice el texto justo antes, y el texto se arma solo con
// lo que se llena. Lo que el agente ya escribió no se toca.

export type Clase = "texto" | "fecha" | "pesos" | "dia";
export type Campo = { etiqueta: string; clase: Clase; ejemplo?: string };
/** El texto partido en sus espacios: entre cada trozo va un campo. */
export type Plantilla = { trozos: string[]; campos: Campo[] };

const ESPACIO = /_{3,}/g;
const VACIO = "__________";

type Conocido = { antes: RegExp; linea?: RegExp } & Campo;

// Lo que antecede a cada espacio en la maqueta del contrato (lib/reglas/contrato-de-trabajo.ts),
// sin tildes y en mayúsculas. Lo que no está aquí igual sale como campo.
const CONOCIDOS: Conocido[] = [
  { antes: /FECHA DEL CONTRATO:$/, etiqueta: "Fecha del contrato", clase: "fecha" },
  // Así parten los anexos que redacta el agente: «En Santiago, a __________, entre…».
  { antes: /^EN [\p{L} ]+, A$/u, etiqueta: "Fecha del documento", clase: "fecha" },
  { antes: /COMIENZA A (PRESTAR SERVICIOS|TRABAJAR) EN LA OBRA .* EL$/, etiqueta: "Fecha de inicio en la obra", clase: "fecha" },
  { antes: /REPRESENTAD[OA] POR$/, etiqueta: "Quién representa a la empresa", clase: "texto", ejemplo: "Nombre completo" },
  { antes: /CON DOMICILIO EN$/, linea: /^EMPLEADOR/, etiqueta: "Domicilio de la empresa", clase: "texto" },
  { antes: /CON DOMICILIO EN$/, linea: /^TRABAJADOR/, etiqueta: "Domicilio del trabajador", clase: "texto" },
  { antes: /RUT$/, linea: /^EMPLEADOR/, etiqueta: "RUT de la empresa", clase: "texto" },
  { antes: /RUT$/, linea: /^TRABAJADOR/, etiqueta: "RUT del trabajador", clase: "texto" },
  { antes: /SE DESEMPENA COMO$/, etiqueta: "Cargo", clase: "texto", ejemplo: "Por ejemplo, maestro pintor" },
  {
    antes: /JORNADA DE TRABAJO ES$/,
    etiqueta: "Jornada",
    clase: "texto",
    ejemplo: "Por ejemplo, de lunes a jueves de 8:00 a 17:30 y viernes de 8:00 a 16:00",
  },
  { antes: /\$$/, etiqueta: "Sueldo base mensual", clase: "pesos" },
  { antes: /SE PAGA EL DIA$/, etiqueta: "Día de pago", clase: "dia" },
  { antes: /COMIENZA EL$/, etiqueta: "Fecha de inicio", clase: "fecha" },
  { antes: /TERMINA EL$/, etiqueta: "Fecha de término", clase: "fecha" },
];

function campoDe(antes: string): Campo {
  const linea = antes.slice(antes.lastIndexOf("\n") + 1);
  const cerca = normalizar(linea);
  const inicio = normalizar(linea.slice(0, 20));
  const conocido = CONOCIDOS.find((c) => c.antes.test(cerca) && (!c.linea || c.linea.test(inicio)));
  if (conocido) return { etiqueta: conocido.etiqueta, clase: conocido.clase, ...(conocido.ejemplo ? { ejemplo: conocido.ejemplo } : {}) };
  // Sin frase conocida, el nombre son las últimas palabras antes del espacio.
  const palabras = linea.replace(/[^\p{L}\p{N}$ ]+/gu, " ").trim().split(/\s+/).filter(Boolean).slice(-4).join(" ");
  return { etiqueta: palabras ? `${palabras.charAt(0).toUpperCase()}${palabras.slice(1)}…` : "Dato por llenar", clase: "texto" };
}

export function plantillaDe(texto: string): Plantilla {
  const trozos = texto.split(ESPACIO);
  const campos = trozos.slice(0, -1).map((_, indice) => campoDe(trozos.slice(0, indice + 1).join(VACIO)));
  return { trozos, campos };
}

/** Cómo se escribe en el texto lo que se llenó en un campo; vacío deja la línea en blanco. */
export function escrito(clase: Clase, valor: string): string | null {
  const limpio = valor.trim();
  if (!limpio) return null;
  if (clase === "fecha") return /^\d{4}-\d{2}-\d{2}$/.test(limpio) ? fechaConAno(limpio) : null;
  if (clase === "pesos") {
    const pesos = Number(limpio.replace(/\D/g, ""));
    return pesos > 0 ? pesos.toLocaleString("es-CL") : null;
  }
  if (clase === "dia") {
    const dia = Number(limpio);
    return Number.isInteger(dia) && dia >= 1 && dia <= 31 ? String(dia) : null;
  }
  return limpio.replace(/\s+/g, " ");
}

/** El texto con cada campo en su lugar. */
export function armar({ trozos, campos }: Plantilla, valores: string[]): string {
  return trozos.reduce((texto, trozo, indice) => {
    if (indice === 0) return trozo;
    const campo = campos[indice - 1];
    return texto + (escrito(campo.clase, valores[indice - 1] ?? "") ?? VACIO) + trozo;
  }, "");
}
