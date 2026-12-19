import assert from "node:assert/strict";
import { test } from "node:test";
import { hojaDe } from "./hoja";

test("las líneas de firma salen del texto: la hoja trae su propio espacio para firmar", () => {
  const { titulo, cuerpo } = hojaDe(
    "En Santiago, entre Pinturas Soto Limitada y Sergio Valdés.\n\nSexto: Ejemplares.\n\nFirma del Empleador: [firmado] Luis Soto Bravo\n\nFirma del Trabajador: [sin firma]",
    "contrato_trabajo",
  );
  assert.equal(titulo, "Contrato de trabajo");
  assert.equal(cuerpo, "En Santiago, entre Pinturas Soto Limitada y Sergio Valdés.\n\nSexto: Ejemplares.");
});

test("si el texto ya parte con su título, no se repite", () => {
  const { titulo, cuerpo } = hojaDe("CONTRATO DE TRABAJO\n\nFecha del contrato: __________", "contrato_trabajo");
  assert.equal(titulo, "CONTRATO DE TRABAJO");
  assert.equal(cuerpo, "Fecha del contrato: __________");
});

test("un anexo sin título lleva el suyo y pierde las marcas de título", () => {
  const { titulo, cuerpo } = hojaDe("## Primero\nSe prorroga el contrato.\nfirma del trabajador: Matías Orellana, RUT 17.935.426-8.", "anexo");
  assert.equal(titulo, "Anexo de contrato de trabajo");
  assert.equal(cuerpo, "Primero\nSe prorroga el contrato.");
});
