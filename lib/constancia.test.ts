import assert from "node:assert/strict";
import { test } from "node:test";
import type { Prisma } from "@/prisma/generated/client";
import { guardarAvisoAnterior } from "./constancia";

const asignacion = { id: "asignacion-1", trabajadorId: "trabajador-1", contratoMarcoId: "marco-1", contratoMarco: { obraId: "obra-1" } };

function transaccion(anterior: object | null) {
  const filas: { data: Record<string, unknown> }[] = [];
  const tx = {
    aviso: { findUnique: async () => anterior },
    bitacora: { create: async (fila: { data: Record<string, unknown> }) => void filas.push(fila) },
  } as unknown as Prisma.TransactionClient;
  return { tx, filas };
}

test("si el aviso ya existía, lo que decía queda en una fila nueva de la bitácora", async () => {
  const creadoEn = new Date("2026-12-10T12:00:00Z");
  const { tx, filas } = transaccion({ asunto: "Ana no está de acuerdo", texto: "Primera versión", creadoEn, leidoEn: null });
  await guardarAvisoAnterior(tx, "objetado:doc-1", asignacion);
  assert.equal(filas.length, 1);
  const { data } = filas[0]!;
  assert.equal(data["accion"], "reemplazar_aviso");
  assert.equal(data["actor"], "trabajador");
  assert.equal(data["obraId"], "obra-1");
  assert.equal(data["trabajadorId"], "trabajador-1");
  assert.deepEqual(data["entrada"], {
    clave: "objetado:doc-1",
    anterior: { asunto: "Ana no está de acuerdo", texto: "Primera versión", creadoEn, leidoEn: null },
  });
});

test("si el aviso es nuevo, no se escribe nada", async () => {
  const { tx, filas } = transaccion(null);
  await guardarAvisoAnterior(tx, "objetado:doc-2", asignacion);
  assert.equal(filas.length, 0);
});
