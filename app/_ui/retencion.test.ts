import assert from "node:assert/strict";
import { test } from "node:test";
import { filasDelCalculo, partesDe, respaldoDe } from "./retencion";

test("el fundamento se separa en la razón y el cálculo línea por línea", () => {
  const fundamento =
    "Venció el plazo y noviembre sigue sin calzar.\n\nCálculo:\nHernán Poblete Garrido: 11 días sin cotizar × $35.000 = $385.000\nTotal: $385.000.";
  assert.deepEqual(partesDe(fundamento), {
    razon: "Venció el plazo y noviembre sigue sin calzar.",
    calculo: ["Hernán Poblete Garrido: 11 días sin cotizar × $35.000 = $385.000", "Total: $385.000."],
  });
});

test("un fundamento sin cálculo queda entero como razón", () => {
  assert.deepEqual(partesDe("Faltan los papeles del mes."), { razon: "Faltan los papeles del mes.", calculo: [] });
});

// Así llegó el cálculo de la retención de noviembre en la corrida del 20 de diciembre.
const CALCULO = [
  "Hernán Poblete Garrido: 11 días trabajados sin cotizar.",
  "Base de cada día: el sueldo de su contrato de trabajo dividido en 30 días.",
  "Cotizaciones que faltan, 24,33 % de esa base: AFP, cotización obligatoria 10 %; Salud 7 %; Seguro de accidentes del trabajo, tasa básica 0,93 %.",
  "Estos porcentajes están por confirmar con el abogado y con Previred: cambian con la AFP de cada persona, el tipo de contrato y la mutual.",
  "Estimación de los días sin cotizar: $57.094. Es la misma cuenta del monto en riesgo de la obra.",
  "Total: $57.094. Es una referencia para decidir, no lo que se le debe a cada trabajador.",
];

test("el cálculo queda en filas: días, base, cada cotización con su porcentaje y el total", () => {
  const { filas, notas } = filasDelCalculo(CALCULO);
  assert.deepEqual(
    filas.map(({ etiqueta, valor, parte, total }) => [etiqueta, valor, Boolean(parte), Boolean(total)]),
    [
      ["Hernán Poblete Garrido", "11 días sin cotizar", false, false],
      ["Base de cada día", "", false, false],
      ["Cotizaciones que faltan", "24,33 %", false, false],
      ["AFP, cotización obligatoria", "10 %", true, false],
      ["Salud", "7 %", true, false],
      ["Seguro de accidentes del trabajo, tasa básica", "0,93 %", true, false],
      ["Estimación de los días sin cotizar", "$57.094", false, false],
      ["Total", "$57.094", false, true],
    ],
  );
  assert.equal(filas[1]!.detalle, "El sueldo de su contrato de trabajo dividido en 30 días.");
  assert.equal(filas.at(-1)!.detalle, "Es una referencia para decidir, no lo que se le debe a cada trabajador.");
  assert.deepEqual(notas, [CALCULO[3]]);
});

test("el respaldo legal se separa de la razón y el «por confirmar» se dice una vez", () => {
  const razon = [
    "El cierre de noviembre no cuadra. Falta el certificado F30-1.",
    "Lo permite la ley: La retención solo procede si el contratista no acreditó a tiempo. (Decreto 319 de 2006, art. 23). Por confirmar con el abogado.",
    "Respaldo: Dirección del Trabajo, Dictamen N° 3267/69: no puede retener más que lo adeudado. Por confirmar con el abogado. https://www.dt.gob.cl/dictamen.pdf",
  ].join("\n\n");
  const { texto, respaldo, porConfirmar } = respaldoDe(razon);
  assert.deepEqual(texto, ["El cierre de noviembre no cuadra. Falta el certificado F30-1."]);
  assert.equal(porConfirmar, true);
  assert.deepEqual(respaldo, [
    { texto: "Lo permite la ley: La retención solo procede si el contratista no acreditó a tiempo. (Decreto 319 de 2006, art. 23).", enlace: null },
    { texto: "Dirección del Trabajo, Dictamen N° 3267/69: no puede retener más que lo adeudado.", enlace: "https://www.dt.gob.cl/dictamen.pdf" },
  ]);
});
