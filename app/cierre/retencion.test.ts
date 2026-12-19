import assert from "node:assert/strict";
import { test } from "node:test";
import { partesDe } from "./retencion";

test("el fundamento se separa en la razón y el cálculo línea por línea", () => {
  const fundamento =
    "Venció el plazo y noviembre sigue sin calzar.\n\nCálculo:\nHernán Poblete Garrido: 11 días sin cotizar × $35.000 = $385.000\nTotal: $385.000.";
  assert.deepEqual(partesDe(fundamento), {
    razon: "Venció el plazo y noviembre sigue sin calzar.",
    calculo: ["Hernán Poblete Garrido: 11 días sin cotizar × $35.000 = $385.000", "Total: $385.000."],
  });
});

test("un fundamento sin cálculo queda entero como razón", () => {
  assert.deepEqual(partesDe("Faltan los papeles del mes."), { razon: "Faltan los papeles del mes.", calculo: [] });
});
