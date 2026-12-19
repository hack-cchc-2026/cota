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
  meses: [
    {
      periodo: "2026-11",
      asignacionId: "a",
      contratista: "Pinturas Soto Limitada",
      trabajador: { nombre: "Carlos Fuentes Araya", rut: "15326748-0" },
      diasTrabajados: 16,
      diasCotizados: 11,
      diasPagados: 16,
      estado: "dias_sin_cotizar",
    },
  ],
} satisfies Expediente;

test("una fila por trabajador, con comillas donde hace falta y sin fórmulas", () => {
  const lineas = informeEnCsv(expediente, "2026-12-19").split("\r\n");
  assert.equal(lineas[0], "Informe de documentos laborales, Edificio Torre B");
  assert.equal(lineas[4], `"Pinturas ""Soto""; Limitada";pintura;'=Carlos Fuentes;15326748-0;;Observado;Por decidir;Sin firma;1`);
  assert.equal(lineas[6], "Días trabajados y cotizados por mes");
  assert.equal(lineas[8], "noviembre de 2026;Pinturas Soto Limitada;Carlos Fuentes Araya;15326748-0;16;11;16;Días sin cotizar");
});
