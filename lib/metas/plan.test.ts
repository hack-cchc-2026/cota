import assert from "node:assert/strict";
import { test } from "node:test";
import type { Celda } from "@/lib/expediente/filas";
import { avanceDeLaMeta, habilAntes, habilDespues, metaQueSigue, quePasaHoy, siNoLlega, type PersonaDeLaMeta } from "./plan";

const NOMBRES = { contrato_trabajo: "Contrato de trabajo", derecho_a_saber: "Derecho a saber" };
const AL_DIA: Celda = { estado: "al_dia", documentoId: "d", detalle: null };
const LUNES = "2026-12-28";

function persona(nombre: string, cambios: Partial<PersonaDeLaMeta> = {}): PersonaDeLaMeta {
  return {
    asignacionId: nombre.toLowerCase(),
    nombre,
    ingreso: "pendiente",
    veredicto: "apto",
    veredictoRazon: null,
    enRevision: false,
    celdas: { contrato_trabajo: AL_DIA, derecho_a_saber: AL_DIA },
    ...cambios,
  };
}

test("los días hábiles saltan fines de semana y la Navidad", () => {
  assert.equal(habilAntes(LUNES, 1), "2026-12-24");
  assert.equal(habilAntes(LUNES, 2), "2026-12-23");
  assert.equal(habilAntes(LUNES, 3), "2026-12-22");
  assert.equal(habilDespues("2026-12-19", 0), "2026-12-21");
  assert.equal(habilDespues("2026-12-24", 1), "2026-12-28");
});

test("cuenta las listas y arma el plan hacia atrás de las que faltan", () => {
  const avance = avanceDeLaMeta({
    hoy: "2026-12-19",
    fecha: LUNES,
    cantidad: 5,
    nombres: NOMBRES,
    personas: [
      persona("Ana", { ingreso: "aprobado" }),
      persona("Berta", { ingreso: "aprobado" }),
      persona("Elena", {
        veredicto: "observado",
        celdas: { contrato_trabajo: { estado: "con_observacion", documentoId: "c", detalle: "Falta el anexo de traslado" }, derecho_a_saber: AL_DIA },
      }),
    ],
  });
  assert.equal(avance.listas, 2);
  assert.equal(avance.sinDatos, 2);
  assert.equal(avance.posibles, 5);
  assert.equal(avance.estado, "en_camino");
  const elena = avance.personas[2]!;
  assert.deepEqual(
    elena.pendientes.map((p) => [p.que, p.entrega, p.plazo]),
    [
      ["Corregir el contrato de trabajo: Falta el anexo de traslado", "contratista", "2026-12-23"],
      ["Aprobar el ingreso", "constructora", "2026-12-24"],
    ],
  );
  assert.equal(avance.personas[3]!.pendientes[0]!.plazo, "2026-12-22");
  assert.equal(siNoLlega(avance, elena), 4);
});

test("un papel que falta y una firma pendiente quedan cada uno con su plazo", () => {
  const avance = avanceDeLaMeta({
    hoy: "2026-12-21",
    fecha: LUNES,
    cantidad: 1,
    nombres: NOMBRES,
    personas: [
      persona("Diego", {
        veredicto: "no_apto",
        celdas: {
          contrato_trabajo: { estado: "sin_firma", documentoId: "c", detalle: "No firmó: trabajador" },
          derecho_a_saber: { estado: "falta", documentoId: null, detalle: null },
        },
      }),
    ],
  });
  const [diego] = avance.personas;
  assert.deepEqual(
    diego!.pendientes.map((p) => [p.clave, p.entrega]),
    [
      ["contrato_trabajo:firma", "trabajador"],
      ["derecho_a_saber:falta", "contratista"],
      ["aprobacion", "constructora"],
    ],
  );
});

test("pasado el plazo se atrasa; pasado el límite ya no llega y trae alternativas", () => {
  const base = {
    fecha: LUNES,
    cantidad: 2,
    nombres: NOMBRES,
    personas: [persona("Ana", { ingreso: "aprobado" }), persona("Elena", { veredicto: null, celdas: { contrato_trabajo: { estado: "falta", documentoId: null, detalle: null }, derecho_a_saber: AL_DIA } })],
    reemplazos: [{ asignacionId: "rosa", nombre: "Rosa" }],
  } as const;
  assert.equal(avanceDeLaMeta({ ...base, personas: [...base.personas], reemplazos: [...base.reemplazos], hoy: "2026-12-24" }).estado, "en_riesgo");
  const tarde = avanceDeLaMeta({ ...base, personas: [...base.personas], reemplazos: [...base.reemplazos], hoy: "2026-12-26" });
  assert.equal(tarde.estado, "no_alcanza");
  assert.equal(tarde.posibles, 1);
  assert.deepEqual(tarde.alternativas, [
    { tipo: "entrar_con_menos", cantidad: 1 },
    { tipo: "mover_fecha", fecha: "2026-12-30" },
    { tipo: "reemplazar", asignacionId: "rosa", nombre: "Rosa", en: "Elena" },
  ]);
});

test("la meta se cumple cuando todas están listas, y vence si pasa la fecha", () => {
  const listas = [persona("Ana", { ingreso: "aprobado" })];
  assert.equal(avanceDeLaMeta({ hoy: "2026-12-30", fecha: LUNES, cantidad: 1, nombres: NOMBRES, personas: listas }).estado, "cumplida");
  assert.equal(avanceDeLaMeta({ hoy: "2026-12-29", fecha: LUNES, cantidad: 2, nombres: NOMBRES, personas: listas }).estado, "vencida");
});

test("solo se avisa lo que cambió: caso nuevo, atraso, plazo de mañana", () => {
  const avance = avanceDeLaMeta({ hoy: "2026-12-22", fecha: LUNES, cantidad: 1, nombres: NOMBRES, personas: [persona("Elena")] });
  const elena = avance.personas[0]!;
  assert.equal(elena.proximoPlazo, "2026-12-24");
  assert.equal(quePasaHoy(elena, "2026-12-22", { tieneCaso: false, estado: null, avisadoPara: null }), "abrir");
  assert.equal(quePasaHoy(elena, "2026-12-22", { tieneCaso: true, estado: "en_plazo", avisadoPara: null }), "nada");
  assert.equal(quePasaHoy(elena, "2026-12-23", { tieneCaso: true, estado: "en_plazo", avisadoPara: null }), "recordar");
  assert.equal(quePasaHoy(elena, "2026-12-23", { tieneCaso: true, estado: "en_plazo", avisadoPara: "2026-12-24" }), "nada");
  const tarde = avanceDeLaMeta({ hoy: "2026-12-25", fecha: LUNES, cantidad: 1, nombres: NOMBRES, personas: [persona("Elena")] }).personas[0]!;
  assert.equal(tarde.estado, "atrasada");
  assert.equal(quePasaHoy(tarde, "2026-12-25", { tieneCaso: true, estado: "en_plazo", avisadoPara: "2026-12-24" }), "atraso");
});

test("una persona en dos metas la sigue la meta más próxima", () => {
  const quien = metaQueSigue([
    { id: "lunes-28", fecha: "2026-12-28", creadoEn: new Date("2026-12-19T10:00:00Z"), asignaciones: ["diego", "ana"] },
    { id: "lunes-21", fecha: "2026-12-21", creadoEn: new Date("2026-12-19T11:00:00Z"), asignaciones: ["diego"] },
  ]);
  assert.equal(quien.get("diego"), "lunes-21");
  assert.equal(quien.get("ana"), "lunes-28");
});
