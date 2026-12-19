import assert from "node:assert/strict";
import { test } from "node:test";
import { descargaDeCsv, enCsv } from "./csv";

test("las celdas se separan con punto y coma y las líneas con salto de Windows", () => {
  assert.equal(enCsv([["Nombre", "Días"], ["Carlos", 12]]), "Nombre;Días\r\nCarlos;12\r\n");
});

test("una celda con punto y coma, comillas o salto de línea va entre comillas", () => {
  assert.equal(enCsv([["a;b", 'dijo "no"', "dos\nlíneas"]]), '"a;b";"dijo ""no""";"dos\nlíneas"\r\n');
});

test("lo que parece una fórmula se desactiva con una comilla", () => {
  assert.equal(enCsv([["=SUMA(A1:A9)", "+56 9", "-3", "@algo"]]), "'=SUMA(A1:A9);'+56 9;'-3;'@algo\r\n");
});

test("un dato que falta queda como celda vacía y un número negativo sigue siendo número", () => {
  assert.equal(enCsv([["Carlos", null, 0, -3]]), "Carlos;;0;-3\r\n");
});

test("la descarga lleva la marca inicial, el nombre del archivo y no se guarda en caché", async () => {
  const respuesta = descargaDeCsv("a;b\r\n", "informe.csv");
  assert.equal(respuesta.headers.get("content-disposition"), 'attachment; filename="informe.csv"');
  assert.equal(respuesta.headers.get("cache-control"), "private, no-store");
  assert.deepEqual([...new Uint8Array(await respuesta.arrayBuffer()).slice(0, 3)], [0xef, 0xbb, 0xbf]);
});
