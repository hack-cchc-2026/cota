import "dotenv/config";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { db } from "@/lib/db";
import type { Quien } from "@/lib/permisos";
import { semaforoDe } from ".";

// Necesita la base con los datos inventados. Solo lee.
type Usuario = Extract<Quien, { tipo: "usuario" }>;
const administrador: Usuario = { tipo: "usuario", usuarioId: "administrador", rol: "administrador_obra", empresaId: "andes" };
const soto: Usuario = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Usuario = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };

after(() => db.$disconnect());

test("la constructora ve el semáforo de todos sus contratistas, con color y motivo", async () => {
  const obras = await semaforoDe(administrador);
  const torre = obras.find((o) => o.id === "torre-b");
  assert.ok(torre);
  const pintura = torre.contratistas.find((c) => c.contratoMarcoId === "marco-pintura");
  assert.ok(pintura);
  assert.ok(["verde", "amarillo", "rojo"].includes(pintura.color));
  assert.ok(pintura.motivo.length > 0);
  assert.ok(torre.responsables.length > 0);
});

test("un contratista ve solo su propio semáforo, sin los consejos para la constructora", async () => {
  for (const [quien, empresa] of [[soto, "soto"], [maipo, "maipo"]] as const) {
    const obras = await semaforoDe(quien);
    const marcos = await db.contratoMarco.findMany({ where: { contratistaId: empresa }, select: { id: true } });
    const suyos = new Set(marcos.map((m) => m.id));
    for (const c of obras.flatMap((o) => o.contratistas)) {
      assert.ok(suyos.has(c.contratoMarcoId), `${empresa} ve ${c.contratoMarcoId}`);
      assert.ok(!c.motivos.some((m) => m.frase.includes("No pagues")));
    }
  }
});
