import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db } from "@/lib/db";
import { avisarSiSeRegularizo, retencionesVigentes } from "./regularizar";

// Necesita la base con los datos inventados (`pnpm db:seed`) y el proceso de fondo detenido.
const PRUEBA = "prueba-regularizar";
const MARCO = "marco-enfierradura";
const PERIODO = "2026-09";

async function limpiar() {
  await db.evento.deleteMany({ where: { clave: { startsWith: `regularizada:${PRUEBA}` } } });
  await db.hallazgo.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.propuesta.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.evento.deleteMany({ where: { id: { startsWith: PRUEBA } } });
}

const cierreRecibido = (id: string) =>
  db.evento.create({
    data: {
      id,
      tipo: "cierre_de_mes_recibido",
      obraId: "torre-b",
      porCuentaDeRol: "contratista",
      porCuentaDeEmpresaId: "maipo",
      estado: "terminado",
      datos: { contratoMarcoId: MARCO, periodo: PERIODO, documentos: ["inventado"] },
    },
  });

before(limpiar);
after(async () => {
  await limpiar();
  await db.$disconnect();
});

test("cuando el mes queda sin pendientes, se pide liberar la retención una sola vez", async () => {
  const primero = await cierreRecibido(`${PRUEBA}-1`);
  await db.propuesta.create({
    data: {
      id: `${PRUEBA}-retencion`,
      tipo: "retencion",
      estado: "aprobada",
      obraId: "torre-b",
      contratoMarcoId: MARCO,
      monto: 180_000,
      fundamento: "Cotizaciones de septiembre sin pagar. Inventado.",
      eventoId: primero.id,
    },
  });
  const pendiente = await db.hallazgo.create({
    data: {
      id: `${PRUEBA}-hallazgo`,
      obraId: "torre-b",
      contratoMarcoId: MARCO,
      cruce: "practica_pago",
      regla: "sin_cotizar",
      gravedad: "no_apto",
      descripcion: "Faltan cotizaciones. Inventado.",
      origen: "codigo",
      evidencias: [],
      eventoId: primero.id,
    },
  });
  assert.equal((await retencionesVigentes(MARCO)).find(({ id }) => id === `${PRUEBA}-retencion`)?.periodo, PERIODO);

  const segundo = await cierreRecibido(`${PRUEBA}-2`);
  assert.equal(await avisarSiSeRegularizo(segundo), 0, "con algo pendiente no se pide liberar");

  await db.hallazgo.update({ where: { id: pendiente.id }, data: { estado: "resuelto", resueltoEn: new Date() } });
  assert.equal(await avisarSiSeRegularizo(segundo), 1);
  assert.equal(await avisarSiSeRegularizo(segundo), 0, "el mismo evento no la pide dos veces");

  const [pedido] = await db.evento.findMany({ where: { clave: { startsWith: `regularizada:${PRUEBA}` } } });
  assert.equal(pedido.porCuentaDeRol, "mandante");
  assert.deepEqual(pedido.datos, { contratoMarcoId: MARCO, periodo: PERIODO, propuestaId: `${PRUEBA}-retencion` });

  // Con la liberación ya propuesta, o con la retención liberada, no se vuelve a pedir.
  await db.propuesta.create({
    data: {
      id: `${PRUEBA}-liberacion`,
      tipo: "liberacion",
      obraId: "torre-b",
      contratoMarcoId: MARCO,
      monto: 180_000,
      fundamento: "Septiembre quedó al día. Inventado.",
      liberaId: `${PRUEBA}-retencion`,
    },
  });
  assert.equal(await avisarSiSeRegularizo(await cierreRecibido(`${PRUEBA}-3`)), 0);
  await db.propuesta.update({ where: { id: `${PRUEBA}-retencion` }, data: { liberadaEn: new Date() } });
  assert.equal((await retencionesVigentes(MARCO)).some(({ id }) => id === `${PRUEBA}-retencion`), false);
});
