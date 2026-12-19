import assert from "node:assert/strict";
import { test } from "node:test";
import { juntarIntentos } from "./intentos";

const SERGIO = "Sergio Valdés Orellana";
const noPudo = (hora: string, motivo = "le falta un papel firmado") =>
  `${SERGIO} no pudo entrar a las ${hora}: ${motivo}. Avisé a Pinturas Soto Limitada y a la constructora.`;
// 19 de diciembre en Chile (UTC-3).
const a = (hora: string) => new Date(`2026-12-19T${hora.padStart(5, "0")}:00-03:00`);
const paso = (hora: string, texto = noPudo(hora)) => ({ cuando: a(hora), texto, dePersona: false, clave: null });

test("los intentos seguidos del mismo día y motivo quedan en una línea, con el aviso dicho una vez", () => {
  const vistos = juntarIntentos(["13:24", "13:25", "14:04", "14:14", "14:15", "14:18", "16:22"].map((h) => paso(h)), "2026-12-19");
  assert.equal(vistos.length, 1);
  assert.equal(
    vistos[0].texto,
    `${SERGIO} no pudo entrar 7 veces hoy, la primera a las 13:24 y la última a las 16:22: le falta un papel firmado. Avisé a Pinturas Soto Limitada y a la constructora una sola vez y fui sumando cada intento al mismo aviso.`,
  );
  assert.deepEqual(vistos[0].cuando, a("16:22"));
});

test("intentos en el mismo minuto no repiten la hora", () => {
  const vistos = juntarIntentos([paso("19:23"), paso("19:23"), paso("19:23")], "2026-12-19");
  assert.match(vistos[0].texto, /no pudo entrar 3 veces hoy, todas a las 19:23: le falta un papel firmado\./);
});

test("un solo intento se lee como siempre", () => {
  const vistos = juntarIntentos([paso("13:24")], "2026-12-19");
  assert.equal(vistos[0].texto, noPudo("13:24"));
});

test("si cambia el motivo, o hay otro paso entre medio, no se mezclan", () => {
  const vistos = juntarIntentos(
    [
      paso("13:24"),
      paso("13:25"),
      paso("14:00", noPudo("14:00", "falta que la constructora apruebe su ingreso")),
      paso("15:00", "Le recordé a Pinturas Soto Limitada, porque no hubo respuesta."),
      paso("16:00"),
    ],
    "2026-12-19",
  );
  assert.equal(vistos.length, 4);
  assert.match(vistos[0].texto, /2 veces hoy, la primera a las 13:24 y la última a las 13:25: le falta un papel firmado/);
  assert.equal(vistos[1].texto, noPudo("14:00", "falta que la constructora apruebe su ingreso"));
  assert.equal(vistos[3].texto, noPudo("16:00"));
});

test("los intentos de otro día no dicen «hoy», y días distintos no se juntan", () => {
  const ayer = (hora: string) => ({ ...paso(hora), cuando: new Date(a(hora).getTime() - 86_400_000) });
  const vistos = juntarIntentos([ayer("9:00"), ayer("9:30"), paso("9:00")], "2026-12-19");
  assert.equal(vistos.length, 2);
  assert.match(vistos[0].texto, /no pudo entrar 2 veces, la primera/);
  assert.equal(vistos[1].texto, noPudo("9:00"));
});

test("los intentos con el ingreso suspendido también se juntan", () => {
  const suspendido = (hora: string) =>
    paso(hora, `${SERGIO} intentó entrar a las ${hora} y la portería no lo dejó pasar: su ingreso está suspendido.`);
  const vistos = juntarIntentos([suspendido("8:00"), suspendido("8:10")], "2026-12-19");
  assert.equal(
    vistos[0].texto,
    `${SERGIO} intentó entrar 2 veces hoy, la primera a las 8:00 y la última a las 8:10, y la portería no lo dejó pasar: su ingreso está suspendido.`,
  );
});
