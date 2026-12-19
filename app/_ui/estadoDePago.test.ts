import assert from "node:assert/strict";
import { test } from "node:test";
import { estadoDePago } from "./estadoDePago";

const base = {
  mes: "noviembre",
  contratista: "Pinturas Soto Limitada",
  faltan: [] as string[],
  personas: 8,
  sinCotizar: 0,
  enRevision: false,
  vencido: true,
  limite: "10 de diciembre de 2026",
  retenciones: [],
};

test("sin el F30-1 el estado de pago no se cursa, y dice qué lo libera", () => {
  const estado = estadoDePago({ ...base, faltan: ["Certificado F30-1"] });
  assert.equal(estado.tono, "mal");
  assert.equal(estado.titulo, "El estado de pago de noviembre no se puede cursar");
  assert.deepEqual(estado.porque, ["Falta el certificado F30-1."]);
  assert.match(estado.libera ?? "", /cuando Pinturas Soto Limitada entregue el certificado F30-1\./);
});

test("con días sin cotizar y una retención aprobada, dice cuánto se retiene", () => {
  const estado = estadoDePago({
    ...base,
    sinCotizar: 2,
    retenciones: [{ estado: "aprobada", monto: 385000, decididaPor: "Rodrigo Ibáñez Morales" }],
  });
  assert.equal(estado.tono, "mal");
  assert.deepEqual(estado.porque, ["2 personas tienen días trabajados que no aparecen cotizados."]);
  assert.equal(estado.retiene, "Se retienen $385.000, aprobado por Rodrigo Ibáñez Morales.");
});

test("una retención solo propuesta no se da por retenida", () => {
  const estado = estadoDePago({ ...base, faltan: ["Planilla de cotizaciones"], retenciones: [{ estado: "pendiente", monto: 120000, decididaPor: null }] });
  assert.equal(estado.retiene, "Propongo retener $120.000. No se retiene nada hasta que lo apruebe el administrador de obra.");
  assert.deepEqual(estado.porque, ["Falta la planilla de cotizaciones."]);
});

test("antes del plazo dice «todavía» y cuándo vence", () => {
  const estado = estadoDePago({ ...base, vencido: false, faltan: ["Certificado F30-1", "Planilla de cotizaciones"] });
  assert.equal(estado.titulo, "El estado de pago de noviembre todavía no se puede cursar");
  assert.equal(estado.porque.at(-1), "El plazo para entregar los papeles vence el 10 de diciembre de 2026.");
  assert.match(estado.libera ?? "", /el certificado F30-1 y la planilla de cotizaciones\./);
});

test("con todo entregado y cotizado se puede cursar", () => {
  const estado = estadoDePago(base);
  assert.equal(estado.tono, "bien");
  assert.equal(estado.titulo, "El estado de pago de noviembre se puede cursar");
  assert.equal(estado.libera, null);
});
