import assert from "node:assert/strict";
import { test } from "node:test";
import { deMediacion } from "./mediacion";

test("separa lo que propone la otra parte, la opinión del agente y sus citas", () => {
  const texto =
    "Prorrogar el contrato de Matías Orellana hasta el 31 de enero de 2027. Lo propone Constructora Andes SpA. Mi opinión: calza con el contrato marco, que sigue vigente hasta abril (Contrato marco, página 2: «plazo hasta el 30 de abril de 2027»; Contrato de trabajo, página 1: «faena de pintura (interior)»)";
  assert.deepEqual(deMediacion(texto), {
    propuesta: "Prorrogar el contrato de Matías Orellana hasta el 31 de enero de 2027.",
    quienPropone: "Constructora Andes SpA",
    opinion: "calza con el contrato marco, que sigue vigente hasta abril.",
    citas: ["Contrato marco, página 2: «plazo hasta el 30 de abril de 2027»", "Contrato de trabajo, página 1: «faena de pintura (interior)»"],
  });
});

test("una opinión sin citas queda entera", () => {
  assert.deepEqual(deMediacion("Pagar el bono. Lo propone Pinturas Soto Limitada. Mi opinión: no lo pide el contrato marco."), {
    propuesta: "Pagar el bono.",
    quienPropone: "Pinturas Soto Limitada",
    opinion: "no lo pide el contrato marco.",
    citas: [],
  });
});

test("una propuesta que no viene de una mediación no se toca", () => {
  assert.equal(deMediacion("Enviar a firma el anexo que prorroga su contrato."), null);
});
