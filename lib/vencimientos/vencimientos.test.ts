import assert from "node:assert/strict";
import { test } from "node:test";
import { diasHasta, vigenciasDelLegajo } from "./vigencias";

const contrato = (id: string, termino: string, tipo = "contrato_trabajo") => ({
  id,
  tipo,
  lectura: { tipo, datos: [{ campo: "fecha_termino", valor: termino }] },
});

test("los días se cuentan entre fechas, sin horas", () => {
  assert.equal(diasHasta("2026-12-20", "2026-12-19"), 1);
  assert.equal(diasHasta("2026-12-19", "2026-12-19"), 0);
  assert.equal(diasHasta("2026-12-01", "2026-12-19"), -18);
  assert.equal(diasHasta("2027-01-02", "2026-12-19"), 14);
});

test("un anexo más nuevo con fecha reemplaza la del contrato", () => {
  const vigencias = vigenciasDelLegajo([contrato("anexo", "2027-06-30", "anexo"), contrato("contrato", "2027-03-31")]);
  assert.deepEqual(vigencias, [{ clase: "contrato_trabajo", fecha: "2027-06-30", documentoId: "anexo" }]);
});

test("un contrato sin fecha de término no vence", () => {
  const indefinido = { id: "c", tipo: "contrato_trabajo", lectura: { datos: [{ campo: "plazo", valor: "indefinido" }] } };
  assert.deepEqual(vigenciasDelLegajo([indefinido]), []);
});

test("una fecha mal escrita se ignora y se usa la del documento anterior", () => {
  const vigencias = vigenciasDelLegajo([contrato("nuevo", "hasta el término de la obra"), contrato("viejo", "2027-03-31")]);
  assert.deepEqual(vigencias, [{ clase: "contrato_trabajo", fecha: "2027-03-31", documentoId: "viejo" }]);
});

test("el examen de altura y el permiso de trabajo vencen por su cuenta", () => {
  const examen = { id: "examen", tipo: "examen_altura", lectura: { acredita: { tipo: "examen_altura", hasta: "2027-01-15" } } };
  const permiso = { id: "permiso", tipo: "otro", lectura: { acredita: { tipo: "permiso_trabajo", hasta: "2027-02-01" } } };
  assert.deepEqual(vigenciasDelLegajo([examen, permiso, contrato("contrato", "2027-03-31")]), [
    { clase: "examen_altura", fecha: "2027-01-15", documentoId: "examen" },
    { clase: "permiso_trabajo", fecha: "2027-02-01", documentoId: "permiso" },
    { clase: "contrato_trabajo", fecha: "2027-03-31", documentoId: "contrato" },
  ]);
});
