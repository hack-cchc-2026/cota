import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aQuienEspera,
  cifrasDe,
  cifrasInventadas,
  comparar,
  diasEntre,
  lineaHonesta,
  sinActividad,
  redactarSemana,
  textoDelCodigo,
  ventanas,
  type NumerosDeLaSemana,
} from "./semana";

const vacia: NumerosDeLaSemana = {
  documentosRevisados: 0,
  veredictos: { apto: 0, observado: 0, no_apto: 0 },
  casosAbiertos: 0,
  casosCerrados: 0,
  escalados: 0,
  propuestasAprobadas: 0,
  propuestasRechazadas: 0,
  criteriosNuevos: 0,
  avisosEnviados: 0,
  sinRespuesta: [],
  enOtrasManos: [],
};

const semana: NumerosDeLaSemana = {
  ...vacia,
  documentosRevisados: 42,
  veredictos: { apto: 5, observado: 2, no_apto: 1 },
  casosAbiertos: 9,
  casosCerrados: 6,
  escalados: 2,
  propuestasAprobadas: 3,
  propuestasRechazadas: 1,
  criteriosNuevos: 1,
  sinRespuesta: [
    { titulo: "Falta el anexo de Ana Rojas", quien: "Pinturas Soto", dias: 4 },
    { titulo: "Contrato de Luis Pérez por vencer", quien: "Pinturas Soto", dias: 1 },
  ],
  enOtrasManos: [
    { titulo: "Pedro Díaz trabaja sin contrato", quien: "usted", dias: 2, porque: "escalado" },
    { titulo: "Anexo de traslado de Ana Rojas", quien: "Pinturas Soto", dias: 0, porque: "aprobacion" },
  ],
};

test("la semana son los siete días que terminan en el momento pedido, y la anterior, los siete de antes", () => {
  const { esta, anterior } = ventanas(new Date("2026-12-18T21:00:00Z"));
  assert.equal(esta.desde.toISOString(), "2026-12-11T21:00:00.000Z");
  assert.equal(anterior.desde.toISOString(), "2026-12-04T21:00:00.000Z");
  assert.equal(anterior.hasta.getTime(), esta.desde.getTime());
});

test("los días sin respuesta se cuentan completos y nunca negativos", () => {
  assert.equal(diasEntre(new Date("2026-12-14T10:00:00Z"), new Date("2026-12-18T09:00:00Z")), 3);
  assert.equal(diasEntre(new Date("2026-12-19T10:00:00Z"), new Date("2026-12-18T09:00:00Z")), 0);
});

test("la comparación resta la semana anterior, y sin ella no hay comparación", () => {
  assert.equal(comparar(semana, null), null);
  assert.deepEqual(comparar(semana, { ...vacia, documentosRevisados: 30, casosCerrados: 8 }), {
    documentosRevisados: 12,
    casosCerrados: -2,
    escalados: 2,
    veredictos: 8,
  });
});

test("la línea honesta dice qué escalé, qué espera aprobación de quién y lo que lleva más días pegado", () => {
  const linea = lineaHonesta(semana);
  assert.match(linea, /^Lo que no pude resolver solo:/);
  assert.match(linea, /1 caso lo escalé a usted \(Pedro Díaz trabaja sin contrato\)/);
  assert.match(linea, /1 propuesta espera que Pinturas Soto la decida/);
  assert.match(linea, /«Falta el anexo de Ana Rojas» está pegado hace 4 días porque Pinturas Soto no responde/);
});

test("sin nada pendiente, la línea honesta lo dice", () => {
  assert.equal(lineaHonesta(vacia), "No me quedó nada pegado: lo que abrí esta semana lo pude llevar yo.");
});

test("las cifras de un texto se leen con dígitos, con punto de miles y con palabras, pero no los artículos", () => {
  assert.deepEqual(cifrasDe("Revisé 42 documentos y 1.200 páginas; cerré seis casos y escalé dos"), [42, 1200, 6, 2]);
  assert.deepEqual(cifrasDe("Un caso y una propuesta"), []);
  assert.deepEqual(cifrasDe("DIECISÉIS días"), [16]);
});

test("el resguardo encuentra la cifra que no está en los datos", () => {
  const datos = { obra: "Edificio Torre B", numeros: semana, cambio: comparar(semana, { ...vacia, documentosRevisados: 30 }) };
  assert.deepEqual(cifrasInventadas("Esta semana revisé 42 documentos, 12 más que la anterior, y cerré seis casos.", datos), []);
  assert.deepEqual(cifrasInventadas("Esta semana revisé 45 documentos y cerré siete casos.", datos), [45, 7]);
  // Lo que viene en un título también es un dato.
  assert.deepEqual(cifrasInventadas("Hay un caso pegado hace cuatro días.", datos), []);
});

test("el texto del código pasa su propio resguardo", () => {
  const cambio = comparar(semana, { ...vacia, documentosRevisados: 30 });
  const { texto, destacado } = textoDelCodigo("Edificio Torre B", semana, cambio);
  assert.match(texto, /^Esta semana en Edificio Torre B revisé 42 documentos/);
  assert.match(texto, /12 documentos más que la semana anterior/);
  assert.equal(destacado, "Falta el anexo de Ana Rojas: lleva 4 días sin respuesta.");
  assert.deepEqual(cifrasInventadas(`${destacado} ${texto}`, { numeros: semana, cambio }), []);
});

test("el texto del modelo que pasa el resguardo se guarda tal cual", async () => {
  const salida = await redactarSemana("Edificio Torre B", semana, null, async () => ({
    destacado: "Pinturas Soto lleva cuatro días sin responder por el anexo de Ana Rojas.",
    texto: "Esta semana revisé 42 documentos y cerré 6 casos. Escalé 2.",
  }));
  assert.equal(salida.redactadoPor, "modelo");
  assert.match(salida.texto, /revisé 42 documentos/);
});

test("si el modelo inventa una cifra se le pide de nuevo, y la segunda vez se le cree solo si pasa", async () => {
  const pedidos: (string | null)[] = [];
  const salida = await redactarSemana("Edificio Torre B", semana, null, async (_, correccion) => {
    pedidos.push(correccion);
    return pedidos.length === 1
      ? { destacado: "Una semana intensa.", texto: "Revisé 50 documentos." }
      : { destacado: "Una semana intensa.", texto: "Revisé 42 documentos." };
  });
  assert.equal(pedidos.length, 2);
  assert.match(pedidos[1]!, /cifras que no están en los datos: 50/);
  assert.equal(salida.redactadoPor, "modelo");
});

test("si el modelo insiste en inventar, o falla, queda el texto del código", async () => {
  const inventa = await redactarSemana("Edificio Torre B", semana, null, async () => ({ destacado: "x", texto: "Cerré 99 casos." }));
  assert.equal(inventa.redactadoPor, "codigo");
  assert.deepEqual(inventa.rechazadas, [99]);
  assert.match(inventa.texto, /^Esta semana en Edificio Torre B revisé 42 documentos/);
  const falla = await redactarSemana("Edificio Torre B", semana, null, async () => {
    throw new Error("sin conexión");
  });
  assert.equal(falla.redactadoPor, "codigo");
});

test("al contratista se le dice que el caso está pegado porque usted no ha respondido", () => {
  const linea = lineaHonesta({ ...vacia, sinRespuesta: [{ titulo: "Falta el anexo", quien: "usted", dias: 2 }] });
  assert.match(linea, /«Falta el anexo» está pegado hace 2 días porque usted no ha respondido/);
});

test("una semana sin nada hecho ni pendiente no tiene actividad", () => {
  assert.equal(sinActividad(vacia), true);
  assert.equal(sinActividad({ ...vacia, criteriosNuevos: 1 }), true);
  assert.equal(sinActividad({ ...vacia, avisosEnviados: 1 }), false);
  assert.equal(sinActividad(semana), false);
});

test("el modelo puede decir cuántos casos esperan respuesta: ese total va en los datos", async () => {
  const salida = await redactarSemana("Edificio Torre B", semana, null, async () => ({
    destacado: "Hay 2 casos esperando respuesta.",
    texto: "Revisé 42 documentos y dejé 8 veredictos.",
  }));
  assert.equal(salida.redactadoPor, "modelo");
});

test("lo que espera respuesta desde hoy no dice «0 días»", () => {
  const n = { ...vacia, sinRespuesta: [{ titulo: "Falta el anexo", quien: "usted", dias: 0 }] };
  assert.match(lineaHonesta(n), /está pegado desde hoy porque usted no ha respondido/);
  assert.equal(textoDelCodigo("Edificio Torre B", n, null).destacado, "Falta el anexo: espera respuesta.");
});

test("sin documentos, el texto del código no dice «revisé 0 documentos»", () => {
  const { texto } = textoDelCodigo("Edificio Torre B", { ...vacia, casosAbiertos: 2 }, null);
  assert.match(texto, /^Esta semana en Edificio Torre B no llegaron documentos que revisar, abrí 2 casos y cerré 0\./);
});

test("cada caso espera a quien le toca, dicho para quien lee", () => {
  assert.equal(aQuienEspera({ decide: "mandante" }, false, "Pinturas Soto"), "usted");
  assert.equal(aQuienEspera({ decide: "mandante" }, true, "Pinturas Soto"), "la constructora");
  assert.equal(aQuienEspera({ decide: "contratista" }, false, "Pinturas Soto"), "Pinturas Soto");
  assert.equal(aQuienEspera({ decide: "contratista" }, true, "Pinturas Soto"), "usted");
  assert.equal(aQuienEspera({}, false, "Pinturas Soto"), "Pinturas Soto");
});

test("si solo falta aprobar el ingreso, el caso espera a la constructora", () => {
  assert.equal(aQuienEspera({ decide: "contratista", faltaAprobarIngreso: true }, false, "Pinturas Soto"), "usted");
  assert.equal(aQuienEspera({ faltaAprobarIngreso: true }, true, "Pinturas Soto"), "la constructora");
});
