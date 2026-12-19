export const cx = (...clases: (string | false | null | undefined)[]) => clases.filter(Boolean).join(" ");

const BOTON =
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 ease-salida active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

// En el teléfono los botones crecen: se tocan con el dedo, muchas veces con guantes o de pie en la obra.
const TAMANO = {
  chico: "h-8 px-3 text-13 max-md:h-10",
  medio: "h-10 px-4 text-15 max-md:h-11",
  grande: "h-12 px-6 text-16",
} as const;

const VARIANTE = {
  principal: "bg-primario text-sobre-primario hover:bg-primario-fuerte",
  secundario: "border border-borde-fuerte text-texto hover:bg-hundido",
  fantasma: "text-texto-suave hover:bg-hundido hover:text-texto",
  peligro: "border border-mal text-mal hover:bg-mal-suave",
} as const;

/** Clases de un botón. Sirve igual para un `<button>` y para un enlace que se ve como botón. */
export const boton = (variante: keyof typeof VARIANTE = "secundario", tamano: keyof typeof TAMANO = "medio") =>
  cx(BOTON, TAMANO[tamano], VARIANTE[variante]);

export const enlace = "text-primario underline decoration-primario/30 underline-offset-3 hover:decoration-primario";

export const rotulo = "block text-13 font-medium text-texto";

// En el teléfono la letra del campo va en 16: con menos, el iPhone agranda la página al tocarlo.
const CAMPO =
  "mt-1.5 block w-full rounded-fila border border-borde-fuerte bg-superficie px-3 text-15 font-normal max-md:text-16 text-texto transition-colors duration-150 placeholder:text-texto-tenue hover:border-texto-tenue focus-visible:border-primario focus-visible:outline-offset-0";

export const campo = cx(CAMPO, "h-11");
/** Un campo que va en una fila con otros, sin rótulo encima: del ancho de lo que contiene. */
export const campoEnLinea = cx(CAMPO.replace("mt-1.5 block w-full", "block"), "h-11");
export const areaDeTexto = cx(CAMPO, "py-2.5 leading-normal");

export const archivo =
  "mt-1.5 block w-full cursor-pointer rounded-fila border border-dashed border-borde-fuerte text-13 text-texto-suave transition-colors duration-150 file:mr-3 file:h-11 file:cursor-pointer file:border-0 file:border-r file:border-solid file:border-borde file:bg-hundido file:px-4 file:text-13 file:font-medium file:text-texto hover:border-texto-tenue";
