import assert from "node:assert/strict";
import { test } from "node:test";
import { resumenDelParte, type CuentaDelParte } from "./parte";

const nada: CuentaDelParte = {
  resueltas: 0,
  tuyas: 0,
  conDocumento: false,
  deOtraParte: 0,
  laOtraParte: "Pinturas Soto Limitada",
  escaladas: 0,
  enMarcha: 0,
  obra: "Edificio Torre B",
  esConstructora: true,
};

test("sin casos no hay frase", () => {
  assert.equal(resumenDelParte(nada), "");
});

test("un solo caso va en singular", () => {
  assert.equal(
    resumenDelParte({ ...nada, tuyas: 1, conDocumento: true, esConstructora: false }),
    "Hoy hay una cosa en Edificio Torre B: una necesita tu aprobación, con el documento ya redactado.",
  );
});

test("lo resuelto va primero y lo que sigue el agente, al final", () => {
  assert.equal(
    resumenDelParte({ ...nada, resueltas: 2, deOtraParte: 1, enMarcha: 3 }),
    "Hoy hay 6 cosas en Edificio Torre B: 2 ya se resolvieron; una espera la aprobación de Pinturas Soto Limitada; 3 las sigo yo.",
  );
});

test("lo escalado se dice distinto a cada parte", () => {
  assert.match(resumenDelParte({ ...nada, escaladas: 1 }), /una necesita que intervengas/);
  assert.match(resumenDelParte({ ...nada, escaladas: 1, esConstructora: false, obra: null }), /^Hoy hay una cosa: una pasó al administrador de obra\.$/);
});
