import assert from "node:assert/strict";
import { test } from "node:test";
import type { Expediente } from "./index";
import { informeEnCsv } from "./informe";

const expediente = {
  obra: { id: "o", nombre: "Edificio Torre B" },
  columnas: [{ clave: "contrato_trabajo", nombre: "Contrato de trabajo" }],
  grupos: [
    {
      contratoMarcoId: "m",
      contratista: 'Pinturas "Soto"; Limitada',
      faena: "pintura",
      resumen: { trabajadores: 1, alDia: 0, conPendientes: 1, pendientesPorColumna: {} },
      filas: [
        {
          asignacionId: "a",
          trabajador: { nombre: "=Carlos Fuentes", rut: "15326748-0" },
          funcion: null,
          veredicto: "observado",
          ingreso: "pendiente",
          enRevision: false,
          celdas: { contrato_trabajo: { estado: "sin_firma", documentoId: "d", detalle: null } },
          pendientes: 1,
          otros: [],
        },
      ],
    },
  ],
  resumen: { trabajadores: 1, alDia: 0, conPendientes: 1, pendientesPorColumna: {} },
} satisfies Expediente;

test("una fila por trabajador, con comillas donde hace falta y sin fórmulas", () => {
  const lineas = informeEnCsv(expediente, "2026-12-19").split("\r\n");
  assert.equal(lineas[0], "Informe de documentos laborales, Edificio Torre B");
  assert.equal(lineas[4], `"Pinturas ""Soto""; Limitada";pintura;'=Carlos Fuentes;15326748-0;;Observado;Por decidir;Sin firma;1`);
});
