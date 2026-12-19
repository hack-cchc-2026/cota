import assert from "node:assert/strict";
import { test } from "node:test";
import { juntar } from "./formato";

test("las frases que empiezan igual se dicen una sola vez", () => {
  assert.equal(
    juntar([
      "Falta en el legajo: Derecho a saber.",
      "Falta en el legajo: Entrega de elementos de protección personal.",
      "Falta en el legajo: Entrega del reglamento interno.",
    ]),
    "Falta en el legajo: Derecho a saber, Entrega de elementos de protección personal y Entrega del reglamento interno.",
  );
  assert.equal(
    juntar(["El contrato no dice cuánto se paga.", "El contrato no dice la jornada."]),
    "El contrato no dice cuánto se paga y la jornada.",
  );
});

test("las frases que no empiezan igual no se mezclan", () => {
  assert.equal(juntar(["Pedir la firma", "Un anexo que corrija el sueldo"]), "Pedir la firma. Y 1 más.");
  assert.equal(juntar(["Pedir la firma"]), "Pedir la firma.");
  assert.equal(juntar([]), "");
});
