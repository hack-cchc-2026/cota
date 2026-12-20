import assert from "node:assert/strict";
import { test } from "node:test";
import { datoLeido, urgenciaDe } from "./urgencia";

// Sábado 19 de diciembre; los tres de la carpeta de la demo entran el lunes 21.
const HOY = "2026-12-19";

test("entra el lunes: es urgente y dice el día", () => {
  const { urgente, texto } = urgenciaDe("2026-12-21", HOY);
  assert.equal(urgente, true);
  assert.match(texto, /^Urgente: entra el lunes 21 de diciembre/);
});

test("entra en más de tres días: se puede arreglar en los próximos días", () => {
  const { urgente, texto } = urgenciaDe("2026-12-28", HOY);
  assert.equal(urgente, false);
  assert.match(texto, /próximos días: entra el lunes 28 de diciembre/);
});

test("el contrato ya empezó o empieza hoy: urgente", () => {
  assert.equal(urgenciaDe("2026-08-03", HOY).urgente, true);
  assert.match(urgenciaDe("2026-08-03", HOY).texto, /ya empezó/);
  assert.match(urgenciaDe(HOY, HOY).texto, /empieza hoy/);
});

test("la forma corta para la fila y en qué grupo queda", () => {
  assert.deepEqual(
    ["2026-12-21", "2026-12-24", "2027-01-05", "2026-08-03", null].map((inicio) => {
      const { plazo, corto } = urgenciaDe(inicio, HOY);
      return [plazo, corto];
    }),
    [
      ["urgente", "urgente, entra el lunes 21"],
      ["semana", "entra el jueves 24"],
      ["despues", "entra el 5 de enero"],
      ["urgente", "urgente, ya empezó"],
      ["despues", "sin fecha de inicio"],
    ],
  );
});

test("sin fecha de inicio no se inventa una urgencia", () => {
  assert.equal(urgenciaDe(null, HOY).urgente, false);
  assert.equal(urgenciaDe("cuando termine la obra", HOY).urgente, false);
});

test("lee un campo de lo que extrajo el lector", () => {
  const lectura = { datos: [{ campo: "fecha_inicio", valor: "2026-12-21", texto: "El contrato comienza el 21 de diciembre de 2026.", pagina: 1 }] };
  assert.equal(datoLeido(lectura, "fecha_inicio"), "2026-12-21");
  assert.equal(datoLeido(lectura, "fecha_termino"), null);
  assert.equal(datoLeido(null, "fecha_inicio"), null);
});
