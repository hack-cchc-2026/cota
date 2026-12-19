import assert from "node:assert/strict";
import { test } from "node:test";
import { FALLAS, Rechazo, rechazarAntecedentes } from "./documentos";

const archivo = (nombre: string) => new File(["contenido"], nombre);

test("un envío con un certificado de antecedentes se rechaza con su mensaje", () => {
  assert.throws(
    () => rechazarAntecedentes([archivo("Contrato.pdf"), archivo("CertificadoAntecedentes.pdf")]),
    (error) => error instanceof Rechazo && error.falla === "antecedentes" && error.message === FALLAS.antecedentes,
  );
});

test("un envío sin certificado de antecedentes pasa", () => {
  assert.doesNotThrow(() => rechazarAntecedentes([archivo("Contrato.pdf"), archivo("IMG_001.jpg")]));
});
