import assert from "node:assert/strict";
import { test } from "node:test";
import { enPuntos, ordenDelDia, porQueVaPrimero, resumenDelParte, type CuentaDelParte } from "./parte";

const nada: CuentaDelParte = {
  resueltas: 0,
  tuyas: 0,
  conDocumento: false,
  deOtraParte: 0,
  laOtraParte: "Pinturas Soto Limitada",
  escaladas: 0,
  enMarcha: 0,
  obra: "Edificio Torre B",
  esConstructora: true,
};

test("sin casos no hay frase", () => {
  assert.equal(resumenDelParte(nada), "");
});

test("un solo caso va en singular", () => {
  assert.equal(
    resumenDelParte({ ...nada, tuyas: 1, conDocumento: true, esConstructora: false }),
    "Hoy hay una cosa en Edificio Torre B: una necesita tu aprobación, con el documento ya redactado.",
  );
});

test("lo resuelto va primero y lo que sigue el agente, al final", () => {
  assert.equal(
    resumenDelParte({ ...nada, resueltas: 2, deOtraParte: 1, enMarcha: 3 }),
    "Hoy hay 6 cosas en Edificio Torre B: 2 ya se resolvieron; una espera la aprobación de Pinturas Soto Limitada; 3 las sigo yo.",
  );
});

test("lo escalado se dice distinto a cada parte", () => {
  assert.match(resumenDelParte({ ...nada, escaladas: 1 }), /una necesita que intervengas/);
  assert.match(resumenDelParte({ ...nada, escaladas: 1, esConstructora: false, obra: null }), /^Hoy hay una cosa: una pasó al administrador de obra\.$/);
});

const dia = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
const corta = (plazo: Date) => plazo.toISOString().slice(0, 10);

test("el día se ordena por lo que vence antes, y lo sin plazo va al final", () => {
  const casos = [
    { id: "sin plazo", plazo: null, escalado: false, decide: true },
    { id: "el 24", plazo: dia("2026-12-24"), escalado: false, decide: false },
    { id: "el 22", plazo: dia("2026-12-22"), escalado: false, decide: false },
  ];
  assert.deepEqual(ordenDelDia(casos).map(({ id }) => id), ["el 22", "el 24", "sin plazo"]);
});

test("con el mismo plazo va primero lo escalado y después lo que espera a quien lee", () => {
  const plazo = dia("2026-12-22");
  const casos = [
    { id: "lo sigue el agente", plazo, escalado: false, decide: false },
    { id: "espera a quien lee", plazo, escalado: false, decide: true },
    { id: "escalado", plazo, escalado: true, decide: false },
  ];
  assert.deepEqual(ordenDelDia(casos).map(({ id }) => id), ["escalado", "espera a quien lee", "lo sigue el agente"]);
});

test("manda el orden del agente, y lo que no lo tiene va al final", () => {
  const casos = [
    { id: "sin orden, vence antes", orden: null, plazo: dia("2026-12-20"), escalado: false, decide: false },
    { id: "segundo", orden: 2, plazo: dia("2026-12-20"), escalado: false, decide: false },
    { id: "primero", orden: 1, plazo: dia("2026-12-28"), escalado: false, decide: false },
  ];
  assert.deepEqual(ordenDelDia(casos).map(({ id }) => id), ["primero", "segundo", "sin orden, vence antes"]);
});

test("se dice por qué va primero solo cuando hay más de un caso", () => {
  const primero = { plazo: dia("2026-12-22"), escalado: false, decide: true };
  assert.equal(porQueVaPrimero(primero, 1, corta), null);
  assert.equal(porQueVaPrimero(primero, 3, corta), "Va primero porque es lo que vence antes: el 2026-12-22.");
  assert.equal(porQueVaPrimero({ ...primero, plazo: null }, 3, corta), "Va primero porque espera tu decisión.");
});

test("un texto que enumera se separa en lo de antes, los puntos y el cierre", () => {
  const texto =
    "Le recomiendo no firmar todavía. 1) Noviembre: no aparece en la planilla. Ponga al día esas cotizaciones. 2) Aviso: esta causal pide 30 días (art. 161). 3) Confirme que no tiene fuero. Ya dejé la carta redactada. La decisión es suya.";
  assert.deepEqual(enPuntos(texto), {
    antes: "Le recomiendo no firmar todavía.",
    puntos: [
      "Noviembre: no aparece en la planilla. Ponga al día esas cotizaciones.",
      "Aviso: esta causal pide 30 días (art. 161).",
      "Confirme que no tiene fuero.",
    ],
    despues: "Ya dejé la carta redactada. La decisión es suya.",
  });
});

test("un texto sin enumerar, o con un solo número, queda como está", () => {
  assert.equal(enPuntos("Su contrato termina el 24 de diciembre."), null);
  assert.equal(enPuntos("Falta el anexo 2) de su contrato."), null);
});
