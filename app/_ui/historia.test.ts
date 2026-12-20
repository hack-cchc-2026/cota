import assert from "node:assert/strict";
import { test } from "node:test";
import { hechosDe } from "./historia";

const dia = (n: number) => new Date(2026, 11, n, 10);
const textos = (caso: Parameters<typeof hechosDe>[0]) => hechosDe(caso).map(({ texto }) => texto);

test("los hechos van por fecha aunque se hayan guardado en otro orden", () => {
  const pasos = [
    { cuando: dia(19), texto: "Luis Soto rechazó la propuesta: «No»", dePersona: true },
    { cuando: dia(18), texto: "Propuse prorrogar hasta abril." },
  ];
  assert.deepEqual(textos({ abiertoEn: dia(18), cerradoEn: null, pasos }), ["Propuse prorrogar hasta abril.", "Luis Soto rechazó la propuesta: «No»"]);
  assert.equal(pasos[0]?.cuando.getDate(), 19);
});

test("si lo primero es de una persona, antes va la apertura del caso y nunca con una fecha posterior", () => {
  const pasos = [{ cuando: dia(18), texto: "Luis Soto aprobó la propuesta.", dePersona: true }];
  const hechos = hechosDe({ abiertoEn: dia(19), cerradoEn: null, pasos });
  assert.deepEqual(hechos.map(({ texto }) => texto), ["Abrí el caso.", "Luis Soto aprobó la propuesta."]);
  assert.equal(hechos[0]?.cuando.getDate(), 18);
  assert.deepEqual(textos({ abiertoEn: dia(18), cerradoEn: null, pasos: [] }), ["Abrí el caso."]);
});

test("un caso cerrado termina en su cierre, sin decirlo dos veces", () => {
  const cerrado = (texto: string) => textos({ abiertoEn: dia(18), cerradoEn: dia(20), pasos: [{ cuando: dia(19), texto }] });
  assert.deepEqual(cerrado("Detecté que faltaba la firma."), ["Detecté que faltaba la firma.", "Cerré el caso."]);
  assert.deepEqual(cerrado("Quedó firmado. Cierro el caso."), ["Quedó firmado. Cierro el caso."]);
});
