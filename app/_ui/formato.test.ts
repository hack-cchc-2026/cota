import assert from "node:assert/strict";
import { test } from "node:test";
import { juntar, resumirFalta } from "./formato";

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

test("una falta se resume en lo que falla", () => {
  assert.equal(
    resumirFalta(
      "El contrato nombra la obra y las fechas caben en el contrato marco, pero el sueldo de $300.000 mensuales por jornada completa es menor al mínimo legal.",
    ),
    "El sueldo de $300.000 mensuales por jornada completa es menor al mínimo legal.",
  );
  assert.equal(
    resumirFalta("Mario Rojas Catalán, RUT 19457632-3, marcó entrada a las 08:01 y su ingreso no está aprobado.", "Mario Rojas Catalán"),
    "Marcó entrada a las 08:01 y su ingreso no está aprobado.",
  );
  assert.equal(
    resumirFalta(
      "El contrato nombra otra obra (Condominio Vista Norte) y no hay anexo de traslado a Edificio Torre B. Los papeles de ingreso sí nombran Torre B, pero el contrato firmado dice otra obra.",
    ),
    "El contrato nombra otra obra (Condominio Vista Norte) y no hay anexo de traslado a Edificio Torre B.",
  );
});

test("una falta que ya es corta queda igual", () => {
  assert.equal(resumirFalta("El contrato no dice la jornada."), "El contrato no dice la jornada.");
});

test("lo mismo que pasó dos veces no se mezcla en una frase", () => {
  assert.equal(
    juntar(["Marcó entrada a las 08:01 y su ingreso no está aprobado.", "Marcó entrada a las 08:02 y su ingreso no está aprobado."]),
    "Marcó entrada a las 08:01 y su ingreso no está aprobado. Y 1 más.",
  );
});
