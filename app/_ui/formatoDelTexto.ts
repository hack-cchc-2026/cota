// El markdown simple que escribe el agente, leído a bloques sin HTML: párrafos, listas y
// negritas. Lo que no se reconoce queda como texto. Nunca se interpreta HTML: lo que venga entre
// < y > se muestra tal cual, como texto.

export type Trozo = { tipo: "texto" | "negrita" | "cursiva"; texto: string };
export type Bloque =
  | { tipo: "parrafo"; lineas: Trozo[][] }
  | { tipo: "titulo"; trozos: Trozo[] }
  | { tipo: "lista"; numerada: boolean; items: Trozo[][] };

const VINETA = /^\s*[-*•]\s+(.*)$/;
const NUMERO = /^\s*\d{1,3}[.)]\s+(.*)$/;
const TITULO = /^\s*#{1,6}\s+(.*)$/;
const RESALTE = /\*\*(.+?)\*\*|__(.+?)__|(?<![\w*])\*(?![\s*])(.+?)(?<![\s*])\*(?![\w*])/g;

export function trozos(linea: string): Trozo[] {
  // Los enlaces del modelo se muestran como su texto, sin dirección; el código, como texto.
  const limpia = linea.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1").replace(/`([^`]+)`/g, "$1");
  const salida: Trozo[] = [];
  let desde = 0;
  for (const m of limpia.matchAll(RESALTE)) {
    if (m.index > desde) salida.push({ tipo: "texto", texto: limpia.slice(desde, m.index) });
    salida.push(m[3] !== undefined ? { tipo: "cursiva", texto: m[3] } : { tipo: "negrita", texto: m[1] ?? m[2] ?? "" });
    desde = m.index + m[0].length;
  }
  if (desde < limpia.length) salida.push({ tipo: "texto", texto: limpia.slice(desde) });
  return salida;
}

export function bloques(texto: string): Bloque[] {
  const salida: Bloque[] = [];
  let actual: Bloque | null = null;
  const cerrar = () => {
    if (actual) salida.push(actual);
    actual = null;
  };
  for (const linea of texto.replace(/\r\n?/g, "\n").split("\n")) {
    if (!linea.trim()) {
      cerrar();
      continue;
    }
    const titulo = TITULO.exec(linea);
    const vineta = VINETA.exec(linea);
    const numero = vineta ? null : NUMERO.exec(linea);
    if (titulo) {
      cerrar();
      salida.push({ tipo: "titulo", trozos: trozos(titulo[1] ?? "") });
    } else if (vineta || numero) {
      const numerada = Boolean(numero);
      const item = trozos(((vineta ?? numero)![1] ?? "").trim());
      const lista: Bloque | null = actual;
      if (lista && (lista as Bloque).tipo === "lista" && (lista as Extract<Bloque, { tipo: "lista" }>).numerada === numerada) {
        (lista as Extract<Bloque, { tipo: "lista" }>).items.push(item);
      } else {
        cerrar();
        actual = { tipo: "lista", numerada, items: [item] };
      }
    } else {
      const parrafo: Bloque | null = actual;
      if (parrafo && (parrafo as Bloque).tipo === "parrafo") {
        (parrafo as Extract<Bloque, { tipo: "parrafo" }>).lineas.push(trozos(linea.trim()));
      } else {
        cerrar();
        actual = { tipo: "parrafo", lineas: [trozos(linea.trim())] };
      }
    }
  }
  cerrar();
  return salida;
}

/** El mismo texto para leerlo en voz alta: sin marcas, y cada ítem de una lista como una frase. */
export function textoParaDecir(texto: string): string {
  const plano = (t: Trozo[]) => t.map((x) => x.texto).join("").trim();
  const conPunto = (frase: string) => (/[.:;!?…]$/.test(frase) ? frase : `${frase}.`);
  return bloques(texto)
    .map((b) =>
      b.tipo === "titulo"
        ? conPunto(plano(b.trozos))
        : b.tipo === "lista"
          ? b.items.map((item) => conPunto(plano(item))).join(" ")
          : b.lineas.map(plano).join(" "),
    )
    .join(" ")
    .trim();
}
