import { inflateRawSync } from "node:zlib";

// Una planilla .xlsx es un zip con XML adentro. Se lee aquí, sin dependencias, lo justo para
// pasarla a texto: el lector del agente la recibe igual que un .csv.

// Topes para que un archivo armado a propósito no deje pegado al servidor: se lee dentro de
// la web, mientras alguien espera la respuesta.
const MAXIMO_DESCOMPRIMIDO = 4 * 1024 * 1024;
const MAXIMO_DE_FILAS = 5000;
const MAXIMO_DE_COLUMNAS = 200;
const MAXIMO_POR_CELDA = 500;
const MAXIMO_DE_TEXTO = 2 * 1024 * 1024;
const MAXIMO_DE_ATRIBUTOS = 2000;

const TERMINA_ETIQUETA = new Set([">", "/", " ", "\n", "\r", "\t"]);

/**
 * Los bloques <etiqueta …>…</etiqueta> de un XML, en orden. Avanza con indexOf y nunca vuelve
 * atrás: una apertura sin cierre corta la lectura, en vez de recorrer el texto entero una vez
 * por cada apertura, que es lo que hace una expresión regular.
 */
function* bloques(xml: string, etiqueta: string): Generator<{ atributos: string; dentro: string }> {
  const abre = `<${etiqueta}`;
  const cierra = `</${etiqueta}>`;
  let desde = 0;
  for (;;) {
    const inicio = xml.indexOf(abre, desde);
    if (inicio < 0) return;
    // <c> no es <col>: la etiqueta tiene que terminar ahí.
    if (!TERMINA_ETIQUETA.has(xml[inicio + abre.length] ?? "")) {
      desde = inicio + abre.length;
      continue;
    }
    const finDeApertura = xml.indexOf(">", inicio);
    if (finDeApertura < 0) return;
    const atributos = xml.slice(inicio + abre.length, finDeApertura);
    if (atributos.length > MAXIMO_DE_ATRIBUTOS) throw new Error("planilla dañada");
    if (atributos.endsWith("/")) {
      yield { atributos: atributos.slice(0, -1), dentro: "" };
      desde = finDeApertura + 1;
      continue;
    }
    const fin = xml.indexOf(cierra, finDeApertura);
    if (fin < 0) return;
    yield { atributos, dentro: xml.slice(finDeApertura + 1, fin) };
    desde = fin + cierra.length;
  }
}

const primero = (xml: string, etiqueta: string) => bloques(xml, etiqueta).next().value?.dentro ?? "";

/** El XML sin los bloques de una etiqueta. */
function sinBloques(xml: string, etiqueta: string): string {
  const abre = `<${etiqueta}`;
  const cierra = `</${etiqueta}>`;
  let salida = "";
  let desde = 0;
  for (;;) {
    const inicio = xml.indexOf(abre, desde);
    if (inicio < 0) return salida + xml.slice(desde);
    const fin = xml.indexOf(cierra, inicio);
    if (fin < 0) return salida + xml.slice(desde, inicio);
    salida += xml.slice(desde, inicio);
    desde = fin + cierra.length;
  }
}

export const pareceExcel = (contenido: Buffer, nombre: string) =>
  /\.xlsx$/i.test(nombre) && contenido.length > 4 && contenido.readUInt32LE(0) === 0x04034b50;

/** Los archivos de un zip que cumplen el filtro. No comprueba sumas: solo se usa para leer. */
function archivosDelZip(zip: Buffer, interesa: (nombre: string) => boolean): Map<string, string> {
  const archivos = new Map<string, string>();
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0) throw new Error("no es un zip");
  const cuantos = zip.readUInt16LE(fin + 10);
  let total = 0;
  let puntero = zip.readUInt32LE(fin + 16);
  for (let i = 0; i < cuantos; i++) {
    if (zip.readUInt32LE(puntero) !== 0x02014b50) throw new Error("zip dañado");
    const metodo = zip.readUInt16LE(puntero + 10);
    const comprimido = zip.readUInt32LE(puntero + 20);
    const largoNombre = zip.readUInt16LE(puntero + 28);
    const largoExtra = zip.readUInt16LE(puntero + 30);
    const largoComentario = zip.readUInt16LE(puntero + 32);
    const local = zip.readUInt32LE(puntero + 42);
    const nombre = zip.toString("utf8", puntero + 46, puntero + 46 + largoNombre);
    puntero += 46 + largoNombre + largoExtra + largoComentario;
    if (!interesa(nombre)) continue;
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const datos = zip.subarray(inicio, inicio + comprimido);
    const contenido =
      metodo === 0 ? datos : inflateRawSync(datos, { maxOutputLength: MAXIMO_DESCOMPRIMIDO - total });
    total += contenido.length;
    if (total > MAXIMO_DESCOMPRIMIDO) throw new Error("planilla demasiado grande");
    archivos.set(nombre, contenido.toString("utf8"));
  }
  return archivos;
}

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const sinEntidades = (texto: string) =>
  texto.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (todo, nombre: string) => {
    if (nombre[0] !== "#") return ENTIDADES[nombre] ?? todo;
    const codigo = nombre[1]?.toLowerCase() === "x" ? parseInt(nombre.slice(2), 16) : parseInt(nombre.slice(1), 10);
    return String.fromCodePoint(codigo);
  });

/** El texto de un bloque: junta todos sus <t>, que es como Excel guarda un texto con formato. */
const textoDe = (xml: string) => sinEntidades([...bloques(xml, "t")].map((t) => t.dentro).join(""));

const atributo = (etiqueta: string, nombre: string) =>
  new RegExp(`\\s${nombre}="([^"]*)"`).exec(etiqueta)?.[1] ?? null;

/** Por cada estilo de celda, si muestra el número como fecha u hora. */
function estilosDeFecha(xml: string | undefined): boolean[] {
  if (!xml) return [];
  const propios = new Map<number, string>();
  for (const { atributos } of bloques(xml, "numFmt")) {
    propios.set(Number(atributo(atributos, "numFmtId")), sinEntidades(atributo(atributos, "formatCode") ?? ""));
  }
  const esFecha = (id: number) => {
    if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47)) return true;
    const codigo = propios.get(id)?.replace(/"[^"]*"|\[[^\]]*\]|\\./g, "") ?? "";
    return /[dmyhs]/i.test(codigo);
  };
  return [...bloques(primero(xml, "cellXfs"), "xf")].map((xf) => esFecha(Number(atributo(xf.atributos, "numFmtId") ?? 0)));
}

const dos = (numero: number) => String(numero).padStart(2, "0");

/** Un número de serie de Excel como fecha, hora o las dos cosas. */
export function fechaDeExcel(serie: number): string {
  const segundos = Math.round(serie * 86400);
  const momento = new Date(Date.UTC(1899, 11, 30) + segundos * 1000);
  const fecha = `${momento.getUTCFullYear()}-${dos(momento.getUTCMonth() + 1)}-${dos(momento.getUTCDate())}`;
  const hora = `${dos(momento.getUTCHours())}:${dos(momento.getUTCMinutes())}`;
  if (serie < 1) return hora;
  return segundos % 86400 === 0 ? fecha : `${fecha} ${hora}`;
}

// Con tres letras alcanza para todas las columnas de Excel; lo que venga después no se lee.
const columnaDe = (referencia: string) =>
  [...(/^[A-Z]{1,3}/.exec(referencia)?.[0] ?? "A")].reduce((suma, letra) => suma * 26 + letra.charCodeAt(0) - 64, 0) - 1;

const celdaDeTexto = (valor: string) => (/[;"\n]/.test(valor) ? `"${valor.replaceAll('"', '""')}"` : valor);

/** Las filas de una hoja, como líneas separadas por punto y coma. */
function filasDe(hoja: string, textos: string[], fechas: boolean[]): string[] {
  const filas: string[] = [];
  let largo = 0;
  for (const fila of bloques(hoja, "row")) {
    const celdas: string[] = [];
    for (const { atributos: etiqueta, dentro } of bloques(fila.dentro, "c")) {
      const tipo = atributo(etiqueta, "t");
      const crudo = sinEntidades(primero(dentro, "v"));
      let valor = crudo;
      if (tipo === "s") valor = textos[Number(crudo)] ?? "";
      else if (tipo === "inlineStr") valor = textoDe(dentro);
      else if (tipo === "b") valor = crudo === "1" ? "sí" : "no";
      else if (!tipo || tipo === "n") {
        const numero = Number(crudo);
        if (crudo && Number.isFinite(numero) && fechas[Number(atributo(etiqueta, "s") ?? -1)]) valor = fechaDeExcel(numero);
      }
      const referencia = atributo(etiqueta, "r");
      const columna = referencia ? columnaDe(referencia) : celdas.length;
      if (columna < 0 || columna >= MAXIMO_DE_COLUMNAS) continue;
      celdas[columna] = valor.trim().slice(0, MAXIMO_POR_CELDA);
    }
    const enOrden = Array.from(celdas, (valor) => celdaDeTexto(valor ?? ""));
    while (enOrden.length > 0 && enOrden.at(-1) === "") enOrden.pop();
    const linea = enOrden.join(";");
    if (linea) filas.push(linea);
    largo += linea.length;
    if (filas.length >= MAXIMO_DE_FILAS || largo > MAXIMO_DE_TEXTO) break;
  }
  return filas;
}

const numeroDeHoja = (nombre: string) => Number(/sheet(\d+)\.xml$/.exec(nombre)?.[1] ?? 0);

/**
 * Pasa una planilla .xlsx a texto, una línea por fila. Devuelve null si no se puede leer o
 * viene vacía. Las fechas y horas salen escritas (2026-12-15, 08:02), no como número de serie.
 */
export function textoDeExcel(contenido: Buffer): string | null {
  try {
    const archivos = archivosDelZip(
      contenido,
      (nombre) =>
        nombre === "xl/sharedStrings.xml" || nombre === "xl/styles.xml" || /^xl\/worksheets\/sheet\d+\.xml$/.test(nombre),
    );
    const compartidos = archivos.get("xl/sharedStrings.xml") ?? "";
    // La guía fonética de un texto (rPh) no es parte de lo que se lee en la celda.
    const textos = [...bloques(compartidos, "si")].map((si) => textoDe(sinBloques(si.dentro, "rPh")).slice(0, MAXIMO_POR_CELDA));
    const fechas = estilosDeFecha(archivos.get("xl/styles.xml"));
    const hojas = [...archivos.keys()]
      .filter((nombre) => nombre.startsWith("xl/worksheets/"))
      .sort((a, b) => numeroDeHoja(a) - numeroDeHoja(b))
      .map((nombre) => filasDe(archivos.get(nombre)!, textos, fechas))
      .filter((filas) => filas.length > 0);
    if (hojas.length === 0) return null;
    return hojas
      .map((filas, indice) => (hojas.length > 1 ? [`Hoja ${indice + 1}`, ...filas] : filas).join("\n"))
      .join("\n\n");
  } catch {
    return null;
  }
}
