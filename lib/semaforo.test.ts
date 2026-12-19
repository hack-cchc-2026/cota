import assert from "node:assert/strict";
import { test } from "node:test";
import { cuentaDelSemaforo, luzDe, peorColor } from "./semaforo/calculo";
import { REGLAS, type Medidas } from "./semaforo/reglas";

const enOrden: Medidas = {
  trabajadores: 5,
  enRegla: 5,
  noAptos: 0,
  observados: 0,
  sinRevisar: 0,
  vencidos: 0,
  porVencer: 0,
  cierre: { periodo: "2026-11", exigible: true, faltan: [], plazoVencido: true, diasSinCotizar: 0 },
  casosEsperando: 0,
  casosEscalados: 0,
  retenciones: 0,
  montoRetenido: 0,
};
const con = (cambio: Partial<Medidas>): Medidas => ({ ...enOrden, ...cambio });
const cierre = (cambio: Partial<Medidas["cierre"]>) => con({ cierre: { ...enOrden.cierre, ...cambio } });

test("sin nada pendiente está en verde y dice cuántos están en regla", () => {
  const luz = luzDe(enOrden);
  assert.equal(luz.color, "verde");
  assert.equal(luz.motivo, "5 de 5 trabajadores en regla, sin papeles vencidos ni pagos pendientes.");
  assert.equal(luz.motivos.length, 0);
});

test("sin F30-1 ni cotizaciones con el plazo vencido es rojo y dice que no se pague", () => {
  const luz = luzDe(cierre({ faltan: ["Certificado F30-1", "Planilla de cotizaciones"] }));
  assert.equal(luz.color, "rojo");
  assert.equal(
    luz.motivo,
    "No entregó Certificado F30-1 y Planilla de cotizaciones del mes, y el plazo ya venció. No pagues el estado de pago hasta que lo entregue.",
  );
  assert.equal(luz.motivos[0]!.destino, "cierre");
});

test("el contratista lee el motivo sin el consejo para la constructora", () => {
  const luz = luzDe(cierre({ faltan: ["Certificado F30-1"] }), "contratista");
  assert.equal(luz.motivo, "No entregó Certificado F30-1 del mes, y el plazo ya venció.");
});

test("trabajadores sin revisar no dejan al contratista en verde", () => {
  const luz = luzDe(con({ trabajadores: 2, enRegla: 0, sinRevisar: 2 }));
  assert.equal(luz.color, "amarillo");
  assert.equal(luz.motivo, "2 trabajadores sin revisar: faltan sus papeles.");
});

test("el mismo papel faltante, todavía en plazo, es amarillo", () => {
  const luz = luzDe(cierre({ faltan: ["Certificado F30-1"], plazoVencido: false }));
  assert.equal(luz.color, "amarillo");
  assert.equal(luz.motivo, "Falta Certificado F30-1 del mes; todavía está en plazo.");
});

test("un mes sin nadie trabajando no exige papeles", () => {
  assert.equal(luzDe(cierre({ exigible: false, faltan: ["Certificado F30-1"] })).color, "verde");
});

test("lo rojo gana sobre lo amarillo, y se guardan todos los motivos en orden", () => {
  const luz = luzDe(con({ porVencer: 2, casosEsperando: 1, retenciones: 1, montoRetenido: 120000 }));
  assert.equal(luz.color, "rojo");
  assert.equal(luz.motivo, "Tiene 1 retención vigente por $120.000. Paga lo retenido a los trabajadores o a la AFP, con comprobante.");
  assert.deepEqual(luz.motivos.map((m) => m.color), ["rojo", "amarillo", "amarillo"]);
});

test("vencidos, escalados y días sin cotizar son rojo; por vencer y no aptos, amarillo", () => {
  assert.equal(luzDe(con({ vencidos: 1 })).color, "rojo");
  assert.equal(luzDe(con({ casosEscalados: 1 })).color, "rojo");
  assert.equal(luzDe(cierre({ diasSinCotizar: 2 })).color, "rojo");
  assert.equal(luzDe(con({ porVencer: 1 })).motivo, "1 contrato o papel vence en los próximos 7 días.");
  assert.equal(luzDe(con({ noAptos: 1, observados: 2, enRegla: 2 })).color, "amarillo");
});

test("todas las reglas están marcadas por confirmar y tienen fundamento", () => {
  for (const regla of REGLAS) {
    assert.equal(regla.porConfirmar, true);
    assert.ok(regla.fundamento.length > 10);
  }
});

test("el color de la obra es el peor de sus contratistas", () => {
  assert.equal(peorColor([]), "verde");
  assert.equal(peorColor(["verde", "amarillo"]), "amarillo");
  assert.equal(peorColor(["amarillo", "rojo", "verde"]), "rojo");
});

test("la cuenta para la entrada dice cuántos hay de cada color", () => {
  const obra = (...colores: ("verde" | "amarillo" | "rojo")[]) => ({ contratistas: colores.map((color) => ({ color })) });
  assert.equal(cuentaDelSemaforo([obra("rojo", "amarillo"), obra("amarillo", "verde")]).frase, "1 en rojo y 2 en amarillo; 1 en verde.");
  assert.equal(cuentaDelSemaforo([obra("verde")]).frase, "Todos en verde.");
  assert.equal(cuentaDelSemaforo([]).frase, "Todavía no hay contratistas.");
  assert.equal(cuentaDelSemaforo([obra("rojo")]).rojo, 1);
});
