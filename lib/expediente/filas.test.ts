import assert from "node:assert/strict";
import { test } from "node:test";
import { COLUMNAS, filaDe, resumir, type AsignacionConPapeles } from "./filas";

const ANTES = new Date("2026-11-05T12:00:00Z");
const VEREDICTO = new Date("2026-11-06T12:00:00Z");
const DESPUES = new Date("2026-11-07T12:00:00Z");

const firmas = (trabajador: boolean) => ({
  firmas: [
    { quien: "empleador", presente: true },
    { quien: "trabajador", presente: trabajador },
  ],
});

const documento = (id: string, columna: string, creadoEn = ANTES, lectura: unknown = null) => ({
  id,
  tipo: columna === "contrato_trabajo" ? ("contrato_trabajo" as const) : ("papel_legajo" as const),
  papel: columna === "contrato_trabajo" ? null : columna,
  nombre: id,
  origen: "subido" as const,
  creadoEn,
  lectura,
});

const completo = () => COLUMNAS.map(({ clave }) => documento(clave, clave, ANTES, firmas(true)));

const asignacion = (cambios: Partial<AsignacionConPapeles> = {}): AsignacionConPapeles => ({
  id: "asignacion",
  trabajador: { nombre: "Persona Inventada", rut: "11111111-1" },
  funcion: "maestro pintor",
  veredicto: "apto",
  veredictoEn: VEREDICTO,
  ingreso: "pendiente",
  documentos: completo(),
  hallazgos: [],
  ...cambios,
});

const estados = (fila: ReturnType<typeof filaDe>) => COLUMNAS.map(({ clave }) => fila.celdas[clave]!.estado);

test("con todo cargado, firmado y sin hallazgos, la fila está al día", () => {
  const fila = filaDe(asignacion());
  assert.deepEqual(estados(fila), ["al_dia", "al_dia", "al_dia", "al_dia"]);
  assert.equal(fila.pendientes, 0);
  assert.equal(fila.enRevision, false);
});

test("un papel que no está cargado falta, y toma el detalle del hallazgo que lo pide", () => {
  const sinProteccion = completo().filter(({ papel }) => papel !== "elementos_de_proteccion_personal");
  const fila = filaDe(
    asignacion({
      veredicto: "observado",
      documentos: sinProteccion,
      hallazgos: [
        {
          regla: "legajo_completo",
          descripcion: "Falta la entrega de elementos de protección personal.",
          evidencias: [{ clase: "ausencia", documentoId: null, falta: "Entrega de elementos de protección personal" }],
        },
      ],
    }),
  );
  const celda = fila.celdas.elementos_de_proteccion_personal!;
  assert.deepEqual(celda, { estado: "falta", documentoId: null, detalle: "Falta la entrega de elementos de protección personal." });
  assert.equal(fila.pendientes, 1);
});

test("un contrato sin la firma del trabajador queda sin firma", () => {
  const documentos = completo().map((papel) => (papel.tipo === "contrato_trabajo" ? { ...papel, lectura: firmas(false) } : papel));
  const celda = filaDe(asignacion({ veredicto: "no_apto", documentos })).celdas.contrato_trabajo!;
  assert.equal(celda.estado, "sin_firma");
  assert.equal(celda.detalle, "No firmó: trabajador");
});

test("un documento citado por un hallazgo abierto queda con observación", () => {
  const fila = filaDe(
    asignacion({
      veredicto: "no_apto",
      hallazgos: [
        {
          regla: "sueldo_minimo",
          descripcion: "El sueldo es menor al mínimo legal.",
          evidencias: [{ clase: "cita", documentoId: "contrato_trabajo", pagina: 1, texto: "sueldo base mensual de $300.000" }],
        },
      ],
    }),
  );
  assert.deepEqual(estados(fila), ["con_observacion", "al_dia", "al_dia", "al_dia"]);
  assert.equal(fila.celdas.contrato_trabajo!.detalle, "El sueldo es menor al mínimo legal.");
});

test("un papel citado como apoyo de un hallazgo del contrato no queda observado", () => {
  const cita = (documentoId: string) => ({ clase: "cita", documentoId, pagina: 1, texto: "en la obra Edificio Torre B" });
  const hallazgo = (regla: string) => ({
    regla,
    descripcion: "El contrato nombra otra obra.",
    evidencias: [cita("contrato_trabajo"), cita("derecho_a_saber")],
  });
  const delContrato = filaDe(asignacion({ veredicto: "no_apto", hallazgos: [hallazgo("lugar_es_la_obra")] }));
  assert.deepEqual(estados(delContrato), ["con_observacion", "al_dia", "al_dia", "al_dia"]);

  // Una regla que no es del contrato sí observa cada documento que cita.
  const deVarios = filaDe(asignacion({ veredicto: "no_apto", hallazgos: [hallazgo("mismo_trabajador")] }));
  assert.deepEqual(estados(deVarios), ["con_observacion", "con_observacion", "al_dia", "al_dia"]);
});

test("lo subido después del veredicto está en revisión, y vale el último documento de cada papel", () => {
  const corregido = documento("contrato-nuevo", "contrato_trabajo", DESPUES);
  const fila = filaDe(asignacion({ documentos: [...completo(), corregido] }));
  assert.deepEqual(fila.celdas.contrato_trabajo, { estado: "en_revision", documentoId: "contrato-nuevo", detalle: null });
  assert.equal(fila.enRevision, true);

  const sinVeredicto = filaDe(asignacion({ veredicto: null, veredictoEn: null }));
  assert.deepEqual(estados(sinVeredicto), ["en_revision", "en_revision", "en_revision", "en_revision"]);
});

test("un borrador del agente no cuenta como el papel: va aparte", () => {
  const borrador = { ...documento("anexo-borrador", "contrato_trabajo", DESPUES), tipo: "anexo" as const, origen: "redactado" as const };
  const fila = filaDe(asignacion({ documentos: [...completo(), borrador] }));
  assert.equal(fila.celdas.contrato_trabajo!.documentoId, "contrato_trabajo");
  assert.equal(fila.enRevision, false);
  assert.deepEqual(fila.otros, [{ documentoId: "anexo-borrador", nombre: "anexo-borrador", borrador: true }]);
});

test("el resumen cuenta trabajadores al día y pendientes por columna", () => {
  const resumen = resumir([filaDe(asignacion()), filaDe(asignacion({ documentos: [] }))]);
  assert.equal(resumen.trabajadores, 2);
  assert.equal(resumen.alDia, 1);
  assert.equal(resumen.conPendientes, 1);
  assert.deepEqual(Object.values(resumen.pendientesPorColumna), [1, 1, 1, 1]);
});
