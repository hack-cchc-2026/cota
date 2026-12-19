import assert from "node:assert/strict";
import { test } from "node:test";
import { ubicar } from "./citas";

const contrato = "Primero: Función.\nEl Trabajador se desempeñará\ncomo maestro pintor (fachadas).\n\nSegundo: Lugar.";

test("encuentra la cita aunque cambien los saltos de línea y las mayúsculas", () => {
  const partes = ubicar(contrato, "el trabajador se desempeñará como maestro pintor (fachadas).");
  assert.ok(partes);
  assert.equal(partes[1], "El Trabajador se desempeñará\ncomo maestro pintor (fachadas).");
  assert.equal(partes.join(""), contrato);
});

test("no marca nada si la cita no está en el texto", () => {
  assert.equal(ubicar(contrato, "como maestro enfierrador"), null);
  assert.equal(ubicar(contrato, "   "), null);
});
