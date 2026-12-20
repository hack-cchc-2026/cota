import assert from "node:assert/strict";
import { test } from "node:test";
import { anotarFallo, estaFrenada, INTENTOS } from "./fiscalizacion/freno";

test("frena a la quinta falla y suelta a los quince minutos", () => {
  const direccion = "203.0.113.7";
  const inicio = 1_000_000;
  for (let i = 1; i < INTENTOS; i++) {
    assert.equal(anotarFallo(direccion, inicio + i), false);
    assert.equal(estaFrenada(direccion, inicio + i), false);
  }
  assert.equal(anotarFallo(direccion, inicio + INTENTOS), true);
  assert.equal(estaFrenada(direccion, inicio + INTENTOS + 1), true);
  assert.equal(estaFrenada("203.0.113.8", inicio + INTENTOS + 1), false);
  assert.equal(estaFrenada(direccion, inicio + 16 * 60_000), false);
});
