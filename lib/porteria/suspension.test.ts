import assert from "node:assert/strict";
import { test } from "node:test";
import { decidirEntrada, decidirEntreVarias, type EstadoEnLaObra } from "./decidir";
import { porqueDicho, responder } from "./frases";

const enRegla: EstadoEnLaObra = {
  veredicto: "apto",
  ingreso: "aprobado",
  inicioMarco: "2026-11-01",
  terminoMarco: "2027-03-31",
  reglasAbiertas: [],
};

test("una suspensión vigente deja afuera aunque los papeles estén en regla", () => {
  assert.deepEqual(decidirEntrada(enRegla, "2026-12-19"), { entra: true });
  assert.deepEqual(decidirEntrada({ ...enRegla, suspension: { porque: "trabajó sin contrato vigente" } }, "2026-12-19"), {
    entra: false,
    motivo: "ingreso_suspendido",
    porque: "trabajó sin contrato vigente",
  });
  assert.deepEqual(decidirEntrada({ ...enRegla, suspension: { porque: null } }, "2026-12-19"), { entra: false, motivo: "ingreso_suspendido" });
  // Sin suspensión, vuelve a decidir como siempre.
  assert.deepEqual(decidirEntrada({ ...enRegla, suspension: null }, "2026-12-19"), { entra: true });
  // Va antes que cualquier otro motivo.
  assert.equal(decidirEntreVarias([{ ...enRegla, veredicto: null, suspension: { porque: null } }], "2026-12-19").entra, false);
  const d = decidirEntrada({ ...enRegla, veredicto: null, suspension: { porque: null } }, "2026-12-19");
  assert.equal(d.entra === false && d.motivo, "ingreso_suspendido");
});

test("la radio dice el porqué de la suspensión y que no pase", () => {
  assert.equal(
    responder.noAutorizado("Sergio Valdés Orellana", "Pinturas Soto", "ingreso_suspendido", true, "trabajó sin contrato vigente"),
    "Portería, aquí control. Negativo, Sergio Valdés no puede entrar: el ingreso está suspendido porque trabajó sin contrato vigente. Ya le avisé a Pinturas Soto. Que no pase. Cambio.",
  );
  assert.match(responder.noAutorizado("Sergio Valdés Orellana", "Pinturas Soto", "ingreso_suspendido"), /el ingreso está suspendido\. Ya le avisé/);
  assert.equal(
    responder.suspendido("Sergio Valdés Orellana", "trabajó sin contrato vigente"),
    "Portería, aquí control. Atención, Sergio Valdés ya no puede entrar a la obra: se suspendió su ingreso porque trabajó sin contrato vigente. Si llega, que no pase. Cambio.",
  );
  assert.equal(
    responder.levantado("Sergio Valdés Orellana"),
    "Portería, aquí control. Atención, Sergio Valdés ya puede entrar de nuevo: se levantó la suspensión. Cambio.",
  );
});

test("el porqué dicho es la primera oración del fundamento, corta", () => {
  assert.equal(porqueDicho("Trabajó sin contrato vigente. El 12 de diciembre figuró en la ficha sin contrato."), "trabajó sin contrato vigente");
  assert.equal(porqueDicho("Porque no tiene las cotizaciones al día."), "no tiene las cotizaciones al día");
  assert.equal(porqueDicho("x".repeat(120)), null);
  assert.equal(porqueDicho(""), null);
});

test("las frases del agente se dicen en minúscula y calzan con lo grabado para la demo", () => {
  assert.equal(porqueDicho("Trabajó en la obra sin contrato vigente. Su contrato venció el 30 de noviembre."), "trabajó en la obra sin contrato vigente");
  assert.equal(porqueDicho("Trabajó en la obra sin el ingreso aprobado. Se levanta cuando la constructora lo apruebe."), "trabajó en la obra sin el ingreso aprobado");
});
