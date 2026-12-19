import assert from "node:assert/strict";
import { test } from "node:test";
import { abreLaObra } from "./trabajo";

const dato = (campo: string, valor: string, texto = valor) => ({ campo, valor, pagina: 1, texto }) as never;
const torreB = {
  datos: [
    dato("horario_obra", "", "lunes a jueves de 8:00 a 17:30 horas y los viernes de 8:00 a 16:00 horas"),
    dato("fecha_inicio", "2026-11-02"),
    dato("fecha_termino", "2027-04-30"),
  ],
};

test("un viernes dentro del contrato la obra abre", () => {
  assert.equal(abreLaObra(torreB, "2026-12-18"), true);
});

test("un sábado y un domingo no abre", () => {
  assert.equal(abreLaObra(torreB, "2026-12-19"), false);
  assert.equal(abreLaObra(torreB, "2026-12-20"), false);
});

test("un feriado no abre aunque caiga en día de semana", () => {
  assert.equal(abreLaObra(torreB, "2026-12-25"), false);
  assert.equal(abreLaObra(torreB, "2026-12-08"), false);
});

test("antes del inicio y después del término del contrato no abre", () => {
  assert.equal(abreLaObra(torreB, "2026-10-30"), false);
  assert.equal(abreLaObra(torreB, "2027-05-03"), false);
});

test("si el contrato dice que trabaja el sábado, el sábado abre", () => {
  const conSabado = { datos: [dato("horario_obra", "", "lunes a sábado de 8:00 a 18:00 horas")] };
  assert.equal(abreLaObra(conSabado, "2026-12-19"), true);
});

test("sin horario leído se supone de lunes a viernes", () => {
  assert.equal(abreLaObra(null, "2026-12-18"), true);
  assert.equal(abreLaObra(null, "2026-12-19"), false);
  assert.equal(abreLaObra({ datos: [dato("fecha_inicio", "2026-11-02")] }, "2026-12-21"), true);
});
