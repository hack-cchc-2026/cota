import assert from "node:assert/strict";
import { test } from "node:test";
import { bloques, textoParaDecir, trozos } from "./formatoDelTexto";

test("negritas y cursivas, sin tocar lo demás", () => {
  assert.deepEqual(trozos("Falta **el examen de altura** de *Bastián*."), [
    { tipo: "texto", texto: "Falta " },
    { tipo: "negrita", texto: "el examen de altura" },
    { tipo: "texto", texto: " de " },
    { tipo: "cursiva", texto: "Bastián" },
    { tipo: "texto", texto: "." },
  ]);
  assert.deepEqual(trozos("2 * 3 = 6"), [{ tipo: "texto", texto: "2 * 3 = 6" }]);
});

test("el HTML y los enlaces quedan como texto", () => {
  assert.deepEqual(trozos('<img src=x onerror="alert(1)"> [aquí](javascript:alert(1))'), [
    { tipo: "texto", texto: '<img src=x onerror="alert(1)"> aquí' },
  ]);
});

test("párrafos, listas y saltos de línea", () => {
  const b = bloques("Qué falta:\n- F30-1 de noviembre\n- Planilla de **cotizaciones**\n\nPlazo:\nhoy a las 18:00\n1. Subirlo\n2. Avisar");
  assert.deepEqual(
    b.map((x) => x.tipo),
    ["parrafo", "lista", "parrafo", "lista"],
  );
  assert.equal(b[1]!.tipo === "lista" && b[1]!.items.length, 2);
  assert.equal(b[2]!.tipo === "parrafo" && b[2]!.lineas.length, 2);
  assert.equal(b[3]!.tipo === "lista" && b[3]!.numerada, true);
});

test("un texto sin formato es un párrafo con sus líneas", () => {
  assert.deepEqual(bloques("Hola.\nSegunda línea."), [
    { tipo: "parrafo", lineas: [[{ tipo: "texto", texto: "Hola." }], [{ tipo: "texto", texto: "Segunda línea." }]] },
  ]);
});

test("para la voz, sin marcas y con cada ítem como frase", () => {
  assert.equal(
    textoParaDecir("Falta:\n- **F30-1** de noviembre\n- Planilla de *cotizaciones*\n\nPlazo: lunes"),
    "Falta: F30-1 de noviembre. Planilla de cotizaciones. Plazo: lunes",
  );
});
