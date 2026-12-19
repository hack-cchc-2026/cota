import assert from "node:assert/strict";
import { test } from "node:test";
import { textoDeCierre } from "./cierre";

test("un cierre con código muestra el último paso; una frase se muestra tal cual", () => {
  const pasos = [{ texto: "Le pedí el anexo." }, { texto: "Rosa ya puede entrar. Cierro el caso." }];
  assert.equal(textoDeCierre("se_resolvio", pasos), "Rosa ya puede entrar. Cierro el caso.");
  assert.equal(textoDeCierre("Aprobado por Luis Soto Bravo.", pasos), "Aprobado por Luis Soto Bravo.");
  assert.equal(textoDeCierre("meta", []), null);
  assert.equal(textoDeCierre(null, pasos), null);
});
