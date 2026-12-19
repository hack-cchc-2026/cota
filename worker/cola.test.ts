import "dotenv/config";
import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import type { ProcesarEvento } from "@/lib/tipos";
import { atender, recuperarAbandonados, recuperarTrasReinicio, tomar } from "./cola";

// Corre contra los datos de la demo (`pnpm db:seed`), con un agente de mentira.

const PRUEBA = "prueba-cola";
const soloDePrueba = { clave: { startsWith: PRUEBA } };
const limpiar = () => db.evento.deleteMany({ where: soloDePrueba });

const nuevo = (clave: string) =>
  encolar(
    db,
    {
      tipo: "documentos_recibidos",
      obraId: "torre-b",
      porCuentaDe: { rol: "contratista", empresaId: "soto" },
      contratoMarcoId: "marco-pintura",
      documentos: [{ documentoId: "caso-01-documento-1", asignacionId: "asignacion-01" }],
    },
    `${PRUEBA}-${clave}`,
  );

const termina: ProcesarEvento = async (evento) => ({ eventoId: evento.id, estado: "terminado", vueltas: 4, error: null });
const falla: ProcesarEvento = async (evento) => ({ eventoId: evento.id, estado: "fallido", vueltas: 0, error: "sin conexión" });

beforeEach(limpiar);
after(async () => {
  await limpiar();
  await db.$disconnect();
});

test("un evento se toma una sola vez y queda terminado", async () => {
  const { id } = await nuevo("uno");
  const [primero, segundo] = await Promise.all([tomar(soloDePrueba), tomar(soloDePrueba)]);
  const tomados = [primero, segundo].filter(Boolean);
  assert.equal(tomados.length, 1);
  assert.equal(tomados[0]!.id, id);
  assert.equal(tomados[0]!.estado, "en_proceso");

  let recibido: unknown;
  const estado = await atender(tomados[0]!, async (evento) => {
    recibido = evento;
    return termina(evento);
  });
  assert.equal(estado, "terminado");
  assert.deepEqual((recibido as { porCuentaDe: unknown }).porCuentaDe, { rol: "contratista", empresaId: "soto" });
  const fila = await db.evento.findUniqueOrThrow({ where: { id } });
  assert.equal(fila.estado, "terminado");
  assert.equal(fila.vueltas, 4);
  assert.ok(fila.terminadoEn);
  assert.equal(await tomar(soloDePrueba), null);
});

test("un evento que falla se reintenta más tarde y al tercer intento queda fallido", async () => {
  const { id } = await nuevo("falla");
  for (const intento of [1, 2]) {
    const fila = await tomar(soloDePrueba);
    assert.equal(fila?.intentos, intento);
    assert.equal(await atender(fila!, falla), "pendiente");
    // Queda para más tarde: ahora mismo no se puede tomar.
    assert.equal(await tomar(soloDePrueba), null);
    await db.evento.update({ where: { id }, data: { disponibleEn: new Date() } });
  }
  assert.equal(await atender((await tomar(soloDePrueba))!, falla), "fallido");
  const fila = await db.evento.findUniqueOrThrow({ where: { id } });
  assert.equal(fila.estado, "fallido");
  assert.equal(fila.error, "sin conexión");
});

test("un evento mal armado queda fallido sin reintentar", async () => {
  const { id } = await db.evento.create({
    data: { tipo: "no_existe", obraId: "torre-b", porCuentaDeRol: "mandante", porCuentaDeEmpresaId: "andes", datos: {}, clave: `${PRUEBA}-malo` },
  });
  assert.equal(await atender((await tomar(soloDePrueba))!, termina), "fallido");
  assert.equal((await db.evento.findUniqueOrThrow({ where: { id } })).intentos, 1);
});

test("la misma clave no entra dos veces a la cola", async () => {
  await nuevo("repetido");
  await assert.rejects(nuevo("repetido"));
});

test("un evento que quedó a medias vuelve a la cola", async () => {
  const { id } = await nuevo("abandonado");
  await db.evento.update({ where: { id }, data: { estado: "en_proceso", tomadoEn: new Date(Date.now() - 31 * 60_000) } });
  assert.ok((await recuperarAbandonados()) >= 1);
  assert.equal((await tomar(soloDePrueba))?.id, id);
});

test("un evento que quedó a medias por tercera vez queda fallido, no vuelve a la cola", async () => {
  const { id } = await nuevo("abandonado-tres-veces");
  await db.evento.update({
    where: { id },
    data: { estado: "en_proceso", intentos: 3, tomadoEn: new Date(Date.now() - 31 * 60_000) },
  });
  await recuperarAbandonados();
  assert.equal((await db.evento.findUniqueOrThrow({ where: { id } })).estado, "fallido");
});

test("quien ya no tiene tomado el evento no escribe su final", async () => {
  const { id } = await nuevo("tomado-dos-veces");
  const primera = (await tomar(soloDePrueba))!;
  assert.equal(primera.id, id);
  // Tardó tanto que el evento volvió a la cola y otro lo tomó.
  await db.evento.update({ where: { id }, data: { estado: "pendiente" } });
  const segunda = (await tomar(soloDePrueba))!;
  await atender(primera, async (evento) => ({ eventoId: evento.id, estado: "fallido", vueltas: 1, error: "tarde" }));
  assert.equal((await db.evento.findUniqueOrThrow({ where: { id } })).estado, "en_proceso");
  await atender(segunda, async (evento) => ({ eventoId: evento.id, estado: "terminado", vueltas: 1, error: null }));
  assert.equal((await db.evento.findUniqueOrThrow({ where: { id } })).estado, "terminado");
});

test("tras un reinicio del servicio, lo que quedó a medias vuelve a la cola sin esperar", async () => {
  const { id } = await nuevo("a-medias-en-el-reinicio");
  await db.evento.update({ where: { id }, data: { estado: "en_proceso", intentos: 1, tomadoEn: new Date() } });
  assert.ok((await recuperarTrasReinicio()) >= 1);
  assert.equal((await db.evento.findUniqueOrThrow({ where: { id } })).estado, "pendiente");
});
