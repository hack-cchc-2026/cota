import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

// Las copias en PDF que se lleva el fiscalizador: un documento suelto, la ficha del contratista
// y la carpeta completa en un solo archivo con índice. Un PDF se entrega tal cual, una foto JPG o
// PNG va en una página y un texto se escribe en páginas. Lo que no se puede convertir no se
// inventa: quien llama entrega el original.

const ANCHO = 595.28;
const ALTO = 841.89;
const MARGEN = 50;
const LETRA = 10;
const RENGLON = 14;

// La letra estándar de un PDF no trae todos los signos: los que no tiene se cambian por uno cercano.
const limpiar = (texto: string) =>
  texto
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\t/g, "    ")
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "?");

function partir(texto: string, letra: PDFFont, tamano: number, ancho: number): string[] {
  const renglones: string[] = [];
  for (const parrafo of limpiar(texto).split("\n")) {
    let actual = "";
    for (const palabra of parrafo.split(" ")) {
      const candidato = actual ? `${actual} ${palabra}` : palabra;
      if (actual && letra.widthOfTextAtSize(candidato, tamano) > ancho) {
        renglones.push(actual);
        actual = palabra;
      } else actual = candidato;
    }
    renglones.push(actual);
  }
  return renglones;
}

/** Escribe renglones en páginas nuevas del documento, una debajo de otra. */
class Hoja {
  private pagina: PDFPage;
  private y = ALTO - MARGEN;
  paginas = 1;
  constructor(
    private pdf: PDFDocument,
    private letra: PDFFont,
    private negrita: PDFFont,
    private en?: number,
  ) {
    this.pagina = this.nueva();
  }
  private nueva() {
    return this.en === undefined ? this.pdf.addPage([ANCHO, ALTO]) : this.pdf.insertPage(this.en + this.paginas - 1, [ANCHO, ALTO]);
  }
  escribir(texto: string, { tamano = LETRA, fuerte = false, espacio = 0 }: { tamano?: number; fuerte?: boolean; espacio?: number } = {}) {
    const letra = fuerte ? this.negrita : this.letra;
    for (const renglon of partir(texto, letra, tamano, ANCHO - 2 * MARGEN)) {
      if (this.y < MARGEN + tamano) {
        this.paginas += 1;
        this.pagina = this.nueva();
        this.y = ALTO - MARGEN;
      }
      this.pagina.drawText(renglon, { x: MARGEN, y: this.y - tamano, size: tamano, font: letra });
      this.y -= Math.max(RENGLON, tamano * 1.35);
    }
    this.y -= espacio;
  }
}

type Archivo = { nombre: string; mime: string | null; contenido: Buffer | null; texto: string | null };

/** Agrega un archivo al final del PDF. Devuelve cuántas páginas ocupó, o 0 si no se pudo convertir. */
async function agregar(pdf: PDFDocument, letra: PDFFont, negrita: PDFFont, archivo: Archivo): Promise<number> {
  try {
    if (archivo.contenido && archivo.mime === "application/pdf") {
      const origen = await PDFDocument.load(archivo.contenido, { ignoreEncryption: true });
      const copias = await pdf.copyPages(origen, origen.getPageIndices());
      copias.forEach((pagina) => pdf.addPage(pagina));
      return copias.length;
    }
    if (archivo.contenido && (archivo.mime === "image/jpeg" || archivo.mime === "image/png")) {
      const imagen = archivo.mime === "image/jpeg" ? await pdf.embedJpg(archivo.contenido) : await pdf.embedPng(archivo.contenido);
      const escala = Math.min((ANCHO - 2 * MARGEN) / imagen.width, (ALTO - 2 * MARGEN) / imagen.height, 1);
      const [ancho, alto] = [imagen.width * escala, imagen.height * escala];
      pdf.addPage([ANCHO, ALTO]).drawImage(imagen, { x: (ANCHO - ancho) / 2, y: (ALTO - alto) / 2, width: ancho, height: alto });
      return 1;
    }
    const texto = archivo.texto ?? (archivo.contenido && archivo.mime?.startsWith("text/") ? archivo.contenido.toString("utf8") : null);
    if (texto != null) {
      const hoja = new Hoja(pdf, letra, negrita);
      hoja.escribir(archivo.nombre, { fuerte: true, tamano: 12, espacio: 8 });
      hoja.escribir(texto);
      return hoja.paginas;
    }
  } catch {
    // Un archivo dañado o con un formato raro no bota la carpeta: se anota que va aparte.
  }
  return 0;
}

/** Un documento como PDF, o null si no se puede convertir y hay que entregar el original. */
export async function enPdf(archivo: Archivo): Promise<Buffer | null> {
  if (archivo.contenido && archivo.mime === "application/pdf") return archivo.contenido;
  const pdf = await PDFDocument.create();
  const [letra, negrita] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)];
  return (await agregar(pdf, letra, negrita, archivo)) > 0 ? Buffer.from(await pdf.save()) : null;
}

export type FichaDelContratista = {
  obra: string;
  filas: { rotulo: string; valor: string }[];
  nota: string;
};

function escribirFicha(hoja: Hoja, ficha: FichaDelContratista) {
  hoja.escribir("Ficha del contratista", { fuerte: true, tamano: 16, espacio: 2 });
  hoja.escribir(ficha.obra, { tamano: 11, espacio: 10 });
  for (const { rotulo, valor } of ficha.filas) hoja.escribir(`${rotulo}: ${valor}`, { tamano: 11 });
  hoja.escribir("", { espacio: 6 });
  hoja.escribir(ficha.nota, { tamano: 9 });
}

export async function fichaEnPdf(ficha: FichaDelContratista): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const [letra, negrita] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)];
  escribirFicha(new Hoja(pdf, letra, negrita), ficha);
  return Buffer.from(await pdf.save());
}

/**
 * La carpeta completa en un solo PDF: la ficha, el índice con la página de cada documento y los
 * documentos uno tras otro. Los que no se pudieron convertir quedan nombrados en el índice.
 */
export async function carpetaEnPdf(ficha: FichaDelContratista, grupos: { titulo: string; archivos: Archivo[] }[]): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const [letra, negrita] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)];
  const indice: { titulo: string; entradas: { nombre: string; pagina: number | null }[] }[] = [];
  for (const grupo of grupos) {
    const entradas: { nombre: string; pagina: number | null }[] = [];
    for (const archivo of grupo.archivos) {
      const desde = pdf.getPageCount() + 1;
      const ocupo = await agregar(pdf, letra, negrita, archivo);
      entradas.push({ nombre: archivo.nombre, pagina: ocupo > 0 ? desde : null });
    }
    indice.push({ titulo: grupo.titulo, entradas });
  }

  // La ficha y el índice van adelante. Primero se escriben para saber cuántas páginas ocupan y
  // después se vuelven a escribir con los números de página ya corridos.
  const escribirPortada = (corrimiento: number) => {
    const hoja = new Hoja(pdf, letra, negrita, 0);
    escribirFicha(hoja, ficha);
    hoja.escribir("", { espacio: 10 });
    hoja.escribir("Índice", { fuerte: true, tamano: 14, espacio: 4 });
    for (const { titulo, entradas } of indice) {
      hoja.escribir(titulo, { fuerte: true, tamano: 11 });
      if (entradas.length === 0) hoja.escribir("   No cargado");
      for (const { nombre, pagina } of entradas) {
        hoja.escribir(`   ${nombre} ${pagina ? `· página ${pagina + corrimiento}` : "· no se pudo convertir a PDF: va en el .zip"}`);
      }
    }
    return hoja.paginas;
  };
  const paginasDePortada = escribirPortada(0);
  for (let i = 0; i < paginasDePortada; i++) pdf.removePage(0);
  escribirPortada(paginasDePortada);
  return Buffer.from(await pdf.save());
}
