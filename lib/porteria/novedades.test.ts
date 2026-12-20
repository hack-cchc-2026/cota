import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db } from "@/lib/db";
import type { Quien } from "@/lib/permisos";
import { MOTIVO } from "./decidir";
import { novedadesDePorteria } from "./novedades";

// Corre contra los datos de la demo: Sergio Valdés (asignacion-10) es de Pinturas Soto, en Torre B.

const administrador: Quien = { tipo: "usuario", usuarioId: "administrador", rol: "administrador_obra", empresaId: "andes" };
const administrativo: Quien = { tipo: "usuario", usuarioId: "administrativo", rol: "administrativo_obra", empresaId: "andes" };
const soto: Quien = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Quien = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };
const portero: Quien = { tipo: "usuario", usuarioId: "portero", rol: "portero", empresaId: "andes" };

const PRUEBA = "prueba-novedades";
const ahora = new Date();
const hace = (minutos: number) => new Date(ahora.getTime() - minutos * 60_000);
// Un día propio: los intentos se cuentan por día, y la base local tiene pruebas a mano de hoy.
const dia = new Date("2000-01-03T00:00:00Z");
const comun = { obraId: "torre-b", usuarioId: "portero", fecha: dia, via: "escrito", respuesta: "Prueba", pregunta: "Prueba" };
const sergio = { asignacionId: "asignacion-10", contratistaId: "soto", nombre: "Sergio Valdés Orellana", rut: "11111111-1" };

const limpiar = () => db.consultaPorteria.deleteMany({ where: { id: { startsWith: PRUEBA } } });

before(async () => {
  await limpiar();
  await db.consultaPorteria.createMany({
    data: [
      { ...comun, ...sergio, id: `${PRUEBA}-1`, resultado: "no_autorizado", motivo: MOTIVO.falta_firma, creadaEn: hace(6) },
      { ...comun, ...sergio, id: `${PRUEBA}-2`, resultado: "no_autorizado", motivo: MOTIVO.falta_firma, creadaEn: hace(4) },
      { ...comun, id: `${PRUEBA}-rut`, resultado: "no_registrado", motivo: "No entra", rut: "22222222-2", creadaEn: hace(3) },
      { ...comun, ...sergio, id: `${PRUEBA}-entro`, resultado: "autorizado", motivo: "Puede entrar", entro: true, creadaEn: hace(1) },
    ],
  });
});
after(async () => {
  await limpiar();
  await db.$disconnect();
});

const mias = <T extends { id: string }>(novedades: T[]) => novedades.filter((n) => n.id.startsWith(PRUEBA));

test("al contratista le salta cada intento de su gente y cuando entra, pero no el RUT desconocido", async () => {
  const novedades = mias(await novedadesDePorteria(soto, hace(10), ahora));
  assert.deepEqual(
    novedades.map((n) => n.tipo),
    ["no_entra", "no_entra", "entro"],
  );
  assert.match(novedades[0]!.titulo, /Sergio Valdés Orellana está en la portería de .* y no puede entrar: le falta un papel firmado/);
  assert.match(novedades[1]!.detalle, /^Segundo intento, /);
  assert.equal(novedades[1]!.accion, "Subir lo que falta");
  assert.match(novedades[2]!.titulo, /^Sergio Valdés Orellana ya entró/);
});

test("la constructora ve los intentos, la entrada y el RUT desconocido", async () => {
  for (const quien of [administrador, administrativo]) {
    const novedades = mias(await novedadesDePorteria(quien, hace(10), ahora));
    assert.deepEqual(
      novedades.map((n) => n.tipo),
      ["no_entra", "no_entra", "desconocido", "entro"],
    );
  }
});

test("otro contratista y el portero no reciben nada", async () => {
  assert.equal(mias(await novedadesDePorteria(maipo, hace(10), ahora)).length, 0);
  assert.equal(mias(await novedadesDePorteria(portero, hace(10), ahora)).length, 0);
});

test("solo lo que pasó después de lo último que vio", async () => {
  const novedades = mias(await novedadesDePorteria(soto, hace(2), ahora));
  assert.deepEqual(
    novedades.map((n) => n.id),
    [`${PRUEBA}-entro`],
  );
});
