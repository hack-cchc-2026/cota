import assert from "node:assert/strict";
import { test } from "node:test";
import { etapaDe, recorridoDe } from "./recorrido";

const dia = (n: number) => new Date(2026, 11, n, 10);

test("cada verbo marca su etapa, con o sin tilde", () => {
  assert.equal(etapaDe("Detecté que no nombra la obra."), "detecte");
  assert.equal(etapaDe("Redacté el anexo de prórroga."), "prepare");
  assert.equal(etapaDe("Te preparé el anexo para que quedes en orden."), "prepare");
  assert.equal(etapaDe("Le recordé a Pinturas Soto que falta la firma."), "recorde");
  assert.equal(etapaDe("Escalé el caso a Rodrigo Ibáñez."), "escale");
  assert.equal(etapaDe("Le propuse a Pinturas Soto enviarlo a firma."), "pedi");
  assert.equal(etapaDe("Dejé su ingreso propuesto para aprobación."), "pedi");
  assert.equal(etapaDe("Dejé un recordatorio para el 22 de diciembre."), "recorde");
  assert.equal(etapaDe("Escale el caso al administrador de obra."), "escale");
  assert.equal(etapaDe("Suspendí el ingreso de Rosa."), "ejecute");
  assert.equal(etapaDe("Levanté la suspensión de Rosa."), "ejecute");
  assert.equal(etapaDe("Comprobé que el anexo quedó firmado."), "comprobe");
  assert.equal(etapaDe("Le avisé a Pinturas Soto Limitada."), null);
});

test("la clave del paso manda sobre el texto", () => {
  assert.equal(etapaDe("Pinturas Soto todavía no responde.", false, "recordar:abc"), "recorde");
  assert.equal(etapaDe("El caso pasa a Rodrigo.", false, "escalar:abc"), "escale");
  assert.equal(etapaDe("Quedó firmado. Cierro el caso.", false, "cierre:abc"), "comprobe");
  assert.equal(etapaDe("Redacté el anexo.", false, "otra:abc"), "prepare");
});

test("de una persona solo cuenta la aprobación", () => {
  assert.equal(etapaDe("Luis Soto Bravo aprobó la propuesta: «Anexo»", true), "ejecute");
  assert.equal(etapaDe("Luis Soto Bravo rechazó la propuesta: «No»", true), null);
});

test("un caso abierto muestra todas las etapas y marca la más lejana como actual", () => {
  const recorrido = recorridoDe({
    estado: "esperando_aprobacion",
    abiertoEn: dia(18),
    pasos: [
      { cuando: dia(18), texto: "Revisé el contrato." },
      { cuando: dia(19), texto: "Redacté el anexo." },
    ],
  });
  assert.equal(recorrido.length, 8);
  assert.deepEqual(
    recorrido.map((p) => p.estado),
    ["hecha", "hecha", "actual", "pendiente", "pendiente", "pendiente", "pendiente", "pendiente"],
  );
  assert.equal(recorrido[1]?.cuando?.getDate(), 19);
});

test("un caso cerrado deja solo las etapas por las que pasó", () => {
  const recorrido = recorridoDe({
    estado: "cerrado",
    abiertoEn: dia(18),
    cerradoEn: dia(20),
    pasos: [
      { cuando: dia(18), texto: "Redacté el anexo." },
      { cuando: dia(19), texto: "Luis Soto Bravo aprobó la propuesta: «Anexo»", dePersona: true },
    ],
  });
  assert.deepEqual(
    recorrido.map((p) => p.etapa),
    ["detecte", "prepare", "ejecute", "cerrado"],
  );
  assert.ok(recorrido.every((p) => p.estado === "hecha"));
});
