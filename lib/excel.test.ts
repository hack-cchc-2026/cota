import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync } from "node:zlib";
import { fechaDeExcel, pareceExcel, textoDeExcel } from "./excel";

/** Un zip mínimo, como el que arma Excel: cada archivo comprimido y el índice al final. */
function zip(archivos: Record<string, string>): Buffer {
  const locales: Buffer[] = [];
  const indice: Buffer[] = [];
  let desde = 0;
  for (const [nombre, texto] of Object.entries(archivos)) {
    const datos = deflateRawSync(Buffer.from(texto, "utf8"));
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(datos.length, 18);
    local.writeUInt16LE(Buffer.byteLength(nombre), 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(datos.length, 20);
    central.writeUInt16LE(Buffer.byteLength(nombre), 28);
    central.writeUInt32LE(desde, 42);
    locales.push(local, Buffer.from(nombre), datos);
    indice.push(central, Buffer.from(nombre));
    desde += 30 + Buffer.byteLength(nombre) + datos.length;
  }
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(Object.keys(archivos).length, 10);
  fin.writeUInt32LE(Buffer.concat(indice).length, 12);
  fin.writeUInt32LE(desde, 16);
  return Buffer.concat([...locales, ...indice, fin]);
}

const ESTILOS = `<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="hh:mm"/></numFmts>
  <cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/></cellXfs></styleSheet>`;
const TEXTOS = `<sst><si><t>RUT</t></si><si><t>Nombre</t></si><si><t>Entrada</t></si><si><t>Fecha</t></si>
  <si><r><t>Carlos </t></r><r><t>Fuentes; Araya</t></r></si><si><t>P&amp;S</t></si></sst>`;
const HOJA = `<worksheet><sheetData>
  <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>
  <row r="2"><c r="A2" t="inlineStr"><is><t>15.326.748-0</t></is></c><c r="B2" t="s"><v>4</v></c><c r="C2" s="2"><v>0.334722222</v></c><c r="D2" s="1"><v>46371</v></c></row>
  <row r="3"><c r="A3" s="1"/></row>
  <row r="4"><c r="B4" t="s"><v>5</v></c><c r="D4"><v>12</v></c></row>
</sheetData></worksheet>`;

test("una planilla de asistencia queda como texto, con fechas y horas escritas", () => {
  const planilla = zip({ "xl/styles.xml": ESTILOS, "xl/sharedStrings.xml": TEXTOS, "xl/worksheets/sheet1.xml": HOJA });
  assert.ok(pareceExcel(planilla, "Control de acceso.XLSX"));
  assert.equal(
    textoDeExcel(planilla),
    ['RUT;Nombre;Entrada;Fecha', '15.326.748-0;"Carlos Fuentes; Araya";08:02;2026-12-15', ";P&S;;12"].join("\n"),
  );
});

test("con varias hojas, cada una va con su número; las vacías no cuentan", () => {
  const hoja = (texto: string) => `<worksheet><sheetData><row><c t="inlineStr"><is><t>${texto}</t></is></c></row></sheetData></worksheet>`;
  const planilla = zip({
    "xl/worksheets/sheet2.xml": hoja("segunda"),
    "xl/worksheets/sheet1.xml": hoja("primera"),
    "xl/worksheets/sheet3.xml": "<worksheet><sheetData/></worksheet>",
  });
  assert.equal(textoDeExcel(planilla), "Hoja 1\nprimera\n\nHoja 2\nsegunda");
});

test("lo que no es una planilla, o viene vacía, no se lee", () => {
  assert.equal(textoDeExcel(Buffer.from("esto no es un zip")), null);
  assert.equal(textoDeExcel(zip({ "xl/worksheets/sheet1.xml": "<worksheet><sheetData/></worksheet>" })), null);
  assert.ok(!pareceExcel(Buffer.from("RUT;Nombre"), "marcas.xlsx"));
});

test("un número de serie de Excel se escribe como fecha, hora o las dos", () => {
  assert.equal(fechaDeExcel(46371), "2026-12-15");
  assert.equal(fechaDeExcel(0.75), "18:00");
  assert.equal(fechaDeExcel(46371.5), "2026-12-15 12:00");
});

// Archivos armados para dejar pegado a quien los lea: tienen que resolverse al tiro.
const rapido = (leer: () => string | null) => {
  const inicio = performance.now();
  const texto = leer();
  assert.ok(performance.now() - inicio < 1500, "la lectura tarda demasiado");
  return texto;
};
const enHoja = (filas: string) => zip({ "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${filas}</sheetData></worksheet>` });

test("una celda en una columna imposible se ignora, sin rellenar hasta ella", () => {
  const planilla = enHoja(`<row><c r="A1" t="inlineStr"><is><t>RUT</t></is></c><c r="ZZZZZZ1"><v>1</v></c><c r="XFD1"><v>2</v></c></row>`);
  assert.equal(rapido(() => textoDeExcel(planilla)), "RUT");
});

test("miles de aperturas sin cierre no hacen recorrer el archivo una vez por cada una", () => {
  assert.equal(rapido(() => textoDeExcel(enHoja("<row>".repeat(200_000)))), null);
  assert.equal(rapido(() => textoDeExcel(enHoja(`<row>${"<c><v>".repeat(200_000)}</row>`))), null);
  assert.equal(rapido(() => textoDeExcel(enHoja(`<row><c ${'r="'.repeat(100_000)}></c></row>`))), null);
});

test("un texto compartido enorme repetido en cada celda no multiplica la salida", () => {
  const planilla = zip({
    "xl/sharedStrings.xml": `<sst><si><t>${"x".repeat(1_000_000)}</t></si></sst>`,
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${`<row>${'<c t="s"><v>0</v></c>'.repeat(50)}</row>`.repeat(2000)}</sheetData></worksheet>`,
  });
  const texto = rapido(() => textoDeExcel(planilla)) ?? "";
  assert.ok(texto.length > 0 && texto.length < 3 * 1024 * 1024);
});
