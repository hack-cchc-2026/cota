import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { estimarMontoEnRiesgo, Porcentajes } from "./riesgo/calculo";

const porcentajes = Porcentajes.parse({
  nota: "prueba",
  diasDelMes: 30,
  descuentosAlTrabajador: [{ nombre: "a", porcentaje: 10, porConfirmar: true }],
  cargoDelEmpleador: [{ nombre: "b", porcentaje: 5, porConfirmar: true }],
});

test("estima solo los días trabajados y no cotizados", () => {
  const riesgo = estimarMontoEnRiesgo(
    [
      { sueldo: 600_000, diasTrabajados: 20, diasCotizados: 15 },
      { sueldo: 900_000, diasTrabajados: 10, diasCotizados: 10 },
      { sueldo: 300_000, diasTrabajados: 10, diasCotizados: null },
      { sueldo: null, diasTrabajados: 4, diasCotizados: 0 },
    ],
    porcentajes,
  );
  // 600.000 / 30 × 5 días × 15 % = 15.000; 300.000 / 30 × 10 días × 15 % = 15.000.
  assert.deepEqual(riesgo, { monto: 30_000, trabajadores: 2, dias: 15, sinSueldo: 1 });
});

test("el archivo editable de porcentajes tiene la forma esperada y todo está por confirmar", () => {
  const archivo = Porcentajes.parse(JSON.parse(readFileSync("contenido/obra/monto-en-riesgo.json", "utf8")));
  assert.ok([...archivo.descuentosAlTrabajador, ...archivo.cargoDelEmpleador].every((p) => p.porConfirmar));
});
