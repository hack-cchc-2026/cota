import assert from "node:assert/strict";
import { test } from "node:test";
import { faltantesDe, type RegistroDelTrabajador } from "./fiscalizacion/faltantes";
import { alcance, puede } from "./permisos";

const completo: RegistroDelTrabajador = {
  papeles: [
    { nombre: "Contrato de trabajo", estado: "al_dia", documentoId: "c1", detalle: null, vence: null },
    { nombre: "Examen de altura física", estado: "al_dia", documentoId: "p1", detalle: null, vence: "2027-03-01" },
  ],
  contratoVence: "2027-01-31",
  asistencia: { diasEnAsistencia: 20, diasEnFicha: 20, diasQueNoCalzan: 0, diasReclamados: 0 },
  mes: { diasTrabajados: 20, diasPagados: 20, diasCotizados: 20 },
  casosAbiertos: 0,
};

test("un registro completo no tiene faltantes", () => {
  assert.deepEqual(faltantesDe(completo, "2026-11", "2026-12-19"), []);
});

test("lo que falta se nombra, no se esconde", () => {
  const faltan = faltantesDe(
    {
      ...completo,
      papeles: [
        { nombre: "Contrato de trabajo", estado: "sin_firma", documentoId: "c1", detalle: "No firmó: trabajador", vence: null },
        { nombre: "Examen de altura física", estado: "falta", documentoId: null, detalle: null, vence: null },
        { nombre: "Permiso de trabajo", estado: "al_dia", documentoId: "p2", detalle: null, vence: "2026-12-01" },
      ],
      contratoVence: "2026-12-10",
      asistencia: { diasEnAsistencia: 20, diasEnFicha: 19, diasQueNoCalzan: 1, diasReclamados: 2 },
      mes: { diasTrabajados: 20, diasPagados: 18, diasCotizados: 15 },
      casosAbiertos: 1,
    },
    "2026-11",
    "2026-12-19",
  );
  assert.deepEqual(faltan, [
    "Contrato de trabajo: No firmó: trabajador",
    "Falta examen de altura física",
    "Permiso de trabajo vencido el 01-12-2026",
    "Contrato de trabajo vencido el 10-12-2026, sin anexo que lo prorrogue",
    "5 días trabajados sin cotizar en noviembre de 2026",
    "2 días trabajados sin pagar en noviembre de 2026",
    "1 día en que la ficha y la asistencia no calzan",
    "2 días que el trabajador dice que no calza",
    "1 caso abierto",
  ]);
});

test("un mes sin cotizaciones o sin cierre queda dicho", () => {
  assert.deepEqual(faltantesDe({ ...completo, mes: { diasTrabajados: 20, diasPagados: null, diasCotizados: null } }, "2026-11", "2026-12-19"), [
    "Sin cotizaciones de noviembre de 2026",
  ]);
  assert.deepEqual(faltantesDe({ ...completo, mes: null }, "2026-11", "2026-12-19"), [
    "Sin cierre de noviembre de 2026: no hay días pagados ni cotizados que comparar",
  ]);
});

test("solo la constructora prepara la carpeta de fiscalización", () => {
  const usuario = (rol: "administrador_obra" | "administrativo_obra" | "contratista" | "portero") =>
    ({ tipo: "usuario", usuarioId: "u", empresaId: "e", rol }) as const;
  assert.equal(puede(usuario("administrador_obra"), "preparar_fiscalizacion"), true);
  assert.equal(puede(usuario("administrativo_obra"), "preparar_fiscalizacion"), true);
  assert.equal(puede(usuario("contratista"), "preparar_fiscalizacion"), false);
  assert.equal(puede(usuario("portero"), "preparar_fiscalizacion"), false);
  assert.equal(puede({ tipo: "trabajador", trabajadorId: "t" }, "preparar_fiscalizacion"), false);
});

test("la carpeta de la constructora no trae previsión, salud, banco ni lo que es solo del contratista", () => {
  const ver = alcance({ tipo: "usuario", usuarioId: "u", empresaId: "constructora", rol: "administrador_obra" });
  for (const privado of [ver.datosContratacion, ver.consentimientos, ver.solicitudes, ver.carpetas]) {
    assert.deepEqual(privado, { id: { in: [] } });
  }
  assert.deepEqual((ver.bitacora as { NOT?: unknown }).NOT, { accion: "rechazar_caso", usuario: { is: { rol: "contratista" } } });
});
