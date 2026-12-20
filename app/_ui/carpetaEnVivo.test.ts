import assert from "node:assert/strict";
import { test } from "node:test";
import { agrupar, resumenDeCarpeta, type Cuenta } from "./carpetaEnVivo";

const BASE: Cuenta = { leyendo: false, leidos: 12, archivos: 12, personas: 3, nuevos: 0, revisando: 0, pueden: 0, porArreglar: 0, urgentes: 0 };

test("mientras lee, cuenta archivos y personas", () => {
  assert.equal(resumenDeCarpeta({ ...BASE, leyendo: true, leidos: 0, personas: 0 }), "Leí 0 de 12 archivos.");
  assert.equal(resumenDeCarpeta({ ...BASE, leyendo: true, leidos: 5, personas: 2 }), "Leí 5 de 12 archivos. Van 2 trabajadores.");
  assert.equal(resumenDeCarpeta({ ...BASE, leyendo: true, leidos: 2, personas: 1 }), "Leí 2 de 12 archivos. Va 1 trabajador.");
});

test("todos nuevos: pide agregarlos, sin el «0 quedan listas»", () => {
  assert.equal(
    resumenDeCarpeta({ ...BASE, nuevos: 3 }),
    "3 trabajadores nuevos. Agrégalos a tu gente y reviso el legajo de cada uno.",
  );
});

test("al final: quién puede entrar y quién tiene algo por arreglar", () => {
  assert.equal(
    resumenDeCarpeta({ ...BASE, pueden: 1, porArreglar: 2, urgentes: 2 }),
    "3 trabajadores: 1 puede entrar y 2 tienen algo por arreglar (2 urgentes).",
  );
  assert.equal(
    resumenDeCarpeta({ ...BASE, pueden: 1, revisando: 2 }),
    "3 trabajadores: 1 puede entrar y a 2 los estoy revisando.",
  );
});

test("mientras falta un veredicto, las filas no se mueven; al final, lo urgente primero", () => {
  const filas = [
    { nombre: "Rodrigo", grupo: "pueden" as const },
    { nombre: "Kevin", grupo: "urgente" as const },
    { nombre: "Marcelo", grupo: null },
  ];
  assert.deepEqual(agrupar(filas), [{ grupo: null, filas }]);
  const listas = filas.map((fila) => ({ ...fila, grupo: fila.grupo ?? ("urgente" as const) }));
  const grupos = agrupar(listas);
  assert.deepEqual(
    grupos.map(({ grupo, filas }) => [grupo, filas.map(({ nombre }) => nombre)]),
    [
      ["urgente", ["Kevin", "Marcelo"]],
      ["pueden", ["Rodrigo"]],
    ],
  );
  assert.deepEqual(agrupar([]), []);
});
