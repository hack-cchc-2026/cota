import assert from "node:assert/strict";
import { test } from "node:test";
import type { Quien } from "@/lib/permisos";
import { porQueNoSeAbre, type ArchivoPorAbrir } from "@/lib/permisos/archivos";

const usuario = (rol: "administrador_obra" | "administrativo_obra" | "contratista"): Quien => ({ tipo: "usuario", usuarioId: "u", rol, empresaId: "e" });
const archivo = (d: Partial<ArchivoPorAbrir>): ArchivoPorAbrir => ({ tipo: "papel_legajo", origen: "subido", nombre: "Papel", papel: null, lectura: null, ...d });
const abre = (quien: Quien, d: Partial<ArchivoPorAbrir>) => porQueNoSeAbre(quien, archivo(d)) === null;

const ADMINISTRADOR = usuario("administrador_obra");
const ADMINISTRATIVO = usuario("administrativo_obra");
const CONTRATISTA = usuario("contratista");
const TRABAJADOR: Quien = { tipo: "trabajador", trabajadorId: "t" };

test("nadie de la constructora abre el examen, el permiso de trabajo ni los antecedentes", () => {
  for (const d of [
    { lectura: { acredita: { tipo: "examen_altura" } } },
    { nombre: "Examen de altura física" },
    { papel: "examen_altura" },
    { lectura: { acredita: { tipo: "permiso_trabajo" } } },
    { nombre: "Certificado de antecedentes.pdf" },
  ]) {
    assert.ok(!abre(ADMINISTRADOR, d), JSON.stringify(d));
    assert.ok(!abre(ADMINISTRATIVO, d), JSON.stringify(d));
    assert.ok(abre(CONTRATISTA, d), "el empleador sí");
    assert.ok(abre(TRABAJADOR, d), "lo suyo sí");
  }
});

test("las planillas las abre solo quien decide la retención", () => {
  for (const tipo of ["planilla_pago", "planilla_cotizaciones"]) {
    assert.ok(abre(ADMINISTRADOR, { tipo }));
    assert.ok(!abre(ADMINISTRATIVO, { tipo }));
    assert.ok(abre(CONTRATISTA, { tipo }));
  }
});

test("lo que necesita para revisar un ingreso se abre", () => {
  for (const d of [{ tipo: "contrato_trabajo" }, { tipo: "anexo" }, { nombre: "Entrega de EPP" }, { tipo: "otro", nombre: "Certificado F30-1" }]) {
    assert.ok(abre(ADMINISTRATIVO, d), JSON.stringify(d));
  }
});
