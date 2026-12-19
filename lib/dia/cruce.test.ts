import assert from "node:assert/strict";
import { test } from "node:test";
import { estadoDelDia, resumirDia } from "./cruce";

const todo = { hayFicha: true, hayAsistencia: true };

test("en la ficha y con marca, calza", () => {
  assert.equal(estadoDelDia({ enFicha: true, enAsistencia: true }, todo), "calza");
});

test("declarado sin marca no calza recién cuando ya hay asistencia", () => {
  const registro = { enFicha: true, enAsistencia: false };
  assert.equal(estadoDelDia(registro, todo), "solo_en_ficha");
  assert.equal(estadoDelDia(registro, { hayFicha: true, hayAsistencia: false }), "esperando_asistencia");
});

test("marca sin declarar no calza recién cuando el contratista cerró su ficha", () => {
  const registro = { enFicha: false, enAsistencia: true };
  assert.equal(estadoDelDia(registro, todo), "solo_en_asistencia");
  assert.equal(estadoDelDia(registro, { hayFicha: false, hayAsistencia: true }), "esperando_ficha");
});

test("sin registro, o con uno vacío, no vino", () => {
  assert.equal(estadoDelDia(null, todo), "no_vino");
  assert.equal(estadoDelDia({ enFicha: false, enAsistencia: false }, todo), "no_vino");
});

test("el resumen no cuenta a quien no vino", () => {
  assert.deepEqual(resumirDia(["calza", "calza", "solo_en_ficha", "esperando_ficha", "no_vino"]), {
    personas: 4,
    calzan: 2,
    noCalzan: 1,
    esperando: 1,
  });
});
