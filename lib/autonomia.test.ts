import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aprobacionesSeguidas,
  CON_PERMISO,
  claseDe,
  debeOfrecer,
  NUNCA_SOLO,
  preguntaDeOferta,
  sePuedeDar,
  UMBRAL,
  type Decision,
} from "./autonomia/reglas";

const aprobada = (porUsuarioId = "u1"): Decision => ({ aprobada: true, cambiada: false, porUsuarioId });

test("nunca se da permiso para sanciones, retenciones, desvinculaciones ni ingresos", () => {
  const acciones = ["enviar_a_firma", "pedir_documento", "proponer", ...NUNCA_SOLO];
  for (const prohibida of NUNCA_SOLO) {
    for (const accion of acciones) {
      assert.equal(sePuedeDar(claseDe(prohibida, accion)), false, claseDe(prohibida, accion));
      assert.equal(sePuedeDar(claseDe("contrato_por_vencer", prohibida)), false);
    }
  }
  assert.equal(sePuedeDar("termino_de_contrato:enviar_a_firma"), false);
  assert.equal(sePuedeDar("desvinculacion:enviar_a_firma"), false);
});

test("la lista de lo que se puede dar no choca con la de lo prohibido", () => {
  for (const clase of Object.keys(CON_PERMISO)) {
    assert.equal(sePuedeDar(clase), true, clase);
    for (const parte of clase.split(":")) assert.ok(!(NUNCA_SOLO as readonly string[]).includes(parte));
  }
});

test("lo que no está en la lista no se puede dar", () => {
  assert.equal(sePuedeDar("papel_por_vencer:pedir_documento"), false);
  assert.equal(sePuedeDar("cualquier_cosa"), false);
  assert.equal(sePuedeDar("toString"), false);
});

test("un rechazo o un borrador cambiado cortan la racha", () => {
  assert.equal(aprobacionesSeguidas([aprobada(), aprobada(), { aprobada: false, cambiada: false, porUsuarioId: "u1" }, aprobada()]).length, 2);
  assert.equal(aprobacionesSeguidas([aprobada(), { aprobada: true, cambiada: true, porUsuarioId: "u1" }, aprobada()]).length, 1);
  assert.equal(aprobacionesSeguidas([]).length, 0);
});

test("se ofrece al llegar al umbral y no si ya hay un permiso vigente", () => {
  const clase = "contrato_por_vencer:enviar_a_firma";
  assert.equal(debeOfrecer(clase, UMBRAL - 1, false), false);
  assert.equal(debeOfrecer(clase, UMBRAL, false), true);
  assert.equal(debeOfrecer(clase, UMBRAL + 3, true), false);
  assert.equal(debeOfrecer("desvinculacion:enviar_a_firma", 10, false), false);
});

test("la pregunta dice cuántas y si fueron todas de quien mira", () => {
  const clase = "contrato_por_vencer:enviar_a_firma";
  const cuatro = [aprobada(), aprobada(), aprobada(), aprobada()];
  assert.match(preguntaDeOferta(clase, cuatro, "u1"), /^Me aprobaste cuatro prórrogas de contrato seguidas sin cambiar nada/);
  assert.match(preguntaDeOferta(clase, [...cuatro, aprobada("u2")], "u1"), /^En esta obra me aprobaron cinco/);
});
