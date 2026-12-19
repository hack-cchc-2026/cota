import assert from "node:assert/strict";
import { test } from "node:test";
import { tieneEspacios } from "@/lib/borradores";
import { maquetaDelContrato } from "@/lib/reglas/contrato-de-trabajo";
import { armar, escrito, plantillaDe } from "./campos";

const maqueta = maquetaDelContrato({
  empresa: { razonSocial: "Pinturas Soto Limitada", rut: "77.153.294-2" },
  trabajador: { nombre: "Sergio Valdés Orellana", rut: "10.987.453-1" },
  obra: { nombre: "Edificio Torre B", direccion: "Avenida Los Canelos 1450", mandante: "Constructora Andes SpA" },
  faena: "pintura",
  terminoMarco: "2027-04-30",
  horarioObra: null,
  cargo: null,
  sueldo: null,
  jornada: null,
});

test("cada espacio de la maqueta del contrato sale con su nombre", () => {
  const { campos } = plantillaDe(maqueta);
  assert.deepEqual(
    campos.map(({ etiqueta }) => etiqueta),
    [
      "Fecha del contrato",
      "Quién representa a la empresa",
      "Domicilio de la empresa",
      "Domicilio del trabajador",
      "Cargo",
      "Jornada",
      "Sueldo base mensual",
      "Día de pago",
      "Fecha de inicio",
    ],
  );
  assert.equal(campos.find(({ etiqueta }) => etiqueta === "Sueldo base mensual")?.clase, "pesos");
});

test("con todo llenado, el texto queda sin espacios y con cada dato escrito como se lee", () => {
  const plantilla = plantillaDe(maqueta);
  const valores = [
    "2026-12-19",
    "Luis Soto Bravo",
    "Pasaje Las Tórtolas 328, Puente Alto",
    "Avenida Central 2840, Pedro Aguirre Cerda",
    "maestro pintor",
    "de lunes a viernes de 8:00 a 17:30",
    "780000",
    "30",
    "2026-12-21",
  ];
  const texto = armar(plantilla, valores);
  assert.equal(tieneEspacios(texto), false);
  assert.match(texto, /Fecha del contrato: 19 de diciembre de 2026/);
  assert.match(texto, /sueldo base mensual es de \$780\.000, antes/);
  assert.match(texto, /se paga el día 30 de cada mes/);
  assert.match(texto, /comienza el 21 de diciembre de 2026 y termina el 30 de abril de 2027/);
  assert.match(texto, /se desempeña como maestro pintor, en la faena de pintura/);
});

test("lo que no se llena queda en blanco, y lo que no se entiende no se escribe", () => {
  const plantilla = plantillaDe(maqueta);
  const texto = armar(plantilla, ["", "Luis Soto Bravo"]);
  assert.equal(tieneEspacios(texto), true);
  assert.match(texto, /representado por Luis Soto Bravo/);
  assert.equal(escrito("dia", "45"), null);
  assert.equal(escrito("pesos", "$ 1.250.000"), "1.250.000");
  assert.equal(escrito("fecha", "mañana"), null);
});

test("un espacio sin frase conocida igual es un campo, nombrado por lo que dice antes", () => {
  const { campos } = plantillaDe("Se prorroga el contrato hasta el día __________ por acuerdo.");
  assert.equal(campos.length, 1);
  assert.equal(campos[0].etiqueta, "Contrato hasta el día…");
});

test("sin espacios no hay campos y el texto no cambia", () => {
  const texto = "Primero: Cargo. El trabajador se desempeña como pintor.";
  const plantilla = plantillaDe(texto);
  assert.equal(plantilla.campos.length, 0);
  assert.equal(armar(plantilla, []), texto);
});

test("un anexo del agente: la fecha del documento y la de inicio en la obra son fechas", () => {
  const anexo =
    "ANEXO DE CONTRATO DE TRABAJO\n\nEn Santiago, a __________, entre Pinturas Soto Limitada y Marcelo Espinoza Riffo.\n\nCUARTO: El Trabajador comienza a prestar servicios en la obra Edificio Torre B el __________. Su permanencia no excederá el 30 de abril de 2027.";
  const { campos } = plantillaDe(anexo);
  assert.deepEqual(
    campos.map(({ etiqueta, clase }) => [etiqueta, clase]),
    [
      ["Fecha del documento", "fecha"],
      ["Fecha de inicio en la obra", "fecha"],
    ],
  );
});
