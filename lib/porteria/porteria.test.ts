import assert from "node:assert/strict";
import { test } from "node:test";
import { decidirEntrada, decidirEntreVarias, type EstadoEnLaObra } from "./decidir";
import { leerRut, reconocer, type Persona } from "./entender";
import { horaDicha, nombreDicho, responder } from "./frases";
import { claveDeAudio } from "./guion";

const soto = { contratistaId: "soto", contratista: "Pinturas Soto SpA" };
const maipo = { contratistaId: "maipo", contratista: "Enfierraduras Maipo Ltda." };
const PERSONAS: Persona[] = [
  { asignacionId: "a-hernan", nombre: "Hernán Poblete Garrido", rut: "13765482-2", ...soto },
  { asignacionId: "a-matias", nombre: "Matías Riquelme Soto", rut: "20345871-1", ...soto },
  { asignacionId: "a-rosa-1", nombre: "Rosa Cárdenas Vidal", rut: "16542873-0", ...soto },
  { asignacionId: "a-rosa-2", nombre: "Rosa Elena Muñoz Tapia", rut: "16842317-9", ...soto },
  { asignacionId: "a-oscar", nombre: "Óscar Vergara Leiva", rut: "17452936-1", ...maipo },
  { asignacionId: "a-oscar-soto", nombre: "Óscar Vergara Pino", rut: "15903417-8", ...soto },
];

const quien = (texto: string) => {
  const r = reconocer(texto, PERSONAS);
  return r.tipo === "una" ? r.persona.asignacionId : r.tipo;
};

test("entiende la pregunta por radio, sin tildes y en cualquier orden", () => {
  assert.equal(quien("Portería a control: ¿puede entrar Hernán Poblete, de Pinturas Soto?"), "a-hernan");
  assert.equal(quien("PORTERIA A CONTROL PUEDE ENTRAR HERNAN POBLETE"), "a-hernan");
  assert.equal(quien("poblete hernan"), "a-hernan");
  assert.equal(quien("Poblete Garrido"), "a-hernan");
});

test("tolera una letra mal transcrita en un nombre largo", () => {
  assert.equal(quien("¿Puede entrar Hernán Pobleti?"), "a-hernan");
});

test("el apellido que está en el nombre de la empresa no cuenta", () => {
  // «Soto» de Pinturas Soto no hace calzar a Matías Riquelme Soto.
  assert.equal(quien("Hernán Poblete de Pinturas Soto"), "a-hernan");
  assert.equal(quien("Matías Riquelme Soto"), "a-matias");
});

test("con un solo nombre o apellido no adivina", () => {
  assert.equal(quien("¿Puede entrar Poblete?"), "ninguna");
  assert.equal(quien("¿Puede entrar Rosa?"), "ninguna");
});

test("si dos calzan igual, pide el RUT; la empresa nombrada desempata", () => {
  const dos = reconocer("Óscar Vergara", PERSONAS);
  assert.equal(dos.tipo, "varias");
  assert.equal(dos.tipo === "varias" && dos.personas.length, 2);
  assert.equal(quien("Óscar Vergara, de Enfierraduras Maipo"), "a-oscar");
  assert.equal(quien("Oscar Vergara de Pinturas Soto"), "a-oscar-soto");
});

test("nadie con ese nombre", () => {
  assert.equal(quien("¿Puede entrar Juan Pérez?"), "ninguna");
  assert.equal(quien("Portería a control"), "sin_datos");
  assert.equal(quien("de Pinturas Soto"), "sin_datos");
});

test("lee el RUT escrito o dictado y lo valida", () => {
  assert.equal(leerRut("13.765.482-2"), "13765482-2");
  assert.equal(leerRut("el rut es 13765482 guion 2"), "13765482-2");
  assert.equal(leerRut("13765482-3"), null);
  assert.equal(leerRut("Hernán Poblete"), undefined);
  assert.equal(quien("RUT 13.765.482-2"), "a-hernan");
  assert.equal(quien("13765482-3"), "rut_no_valido");
  assert.equal(quien("11.111.111-1"), "ninguna");
});

const ESTADO: EstadoEnLaObra = {
  veredicto: "apto",
  ingreso: "aprobado",
  inicioMarco: "2026-09-01",
  terminoMarco: "2027-04-30",
  reglasAbiertas: [],
};
const HOY = "2026-12-19";

test("entra solo con veredicto apto, ingreso aprobado y contrato marco vigente", () => {
  assert.deepEqual(decidirEntrada(ESTADO, HOY), { entra: true });
  assert.deepEqual(decidirEntrada({ ...ESTADO, ingreso: "pendiente" }, HOY), { entra: false, motivo: "falta_aprobar_ingreso" });
  assert.deepEqual(decidirEntrada({ ...ESTADO, ingreso: "rechazado" }, HOY), { entra: false, motivo: "ingreso_rechazado" });
  assert.deepEqual(decidirEntrada(ESTADO, "2027-05-02"), { entra: false, motivo: "contrato_marco_no_vigente" });
  assert.deepEqual(decidirEntrada({ ...ESTADO, veredicto: null }, HOY), { entra: false, motivo: "papeles_en_revision" });
});

test("aprobado no basta si el veredicto cambió después", () => {
  const observado = { ...ESTADO, veredicto: "observado" as const };
  assert.equal(decidirEntrada(observado, HOY).entra, false);
});

test("el motivo es general y sale de la regla del hallazgo", () => {
  const motivo = (veredicto: EstadoEnLaObra["veredicto"], reglas: string[]) => {
    const d = decidirEntrada({ ...ESTADO, veredicto, ingreso: "pendiente", reglasAbiertas: reglas }, HOY);
    return d.entra ? "entra" : d.motivo;
  };
  assert.equal(motivo("no_apto", ["firmas_presentes"]), "falta_firma");
  assert.equal(motivo("observado", ["legajo_completo"]), "falta_papel");
  assert.equal(motivo("no_apto", ["lugar_es_la_obra"]), "otra_obra");
  assert.equal(motivo("observado", ["examen_altura_vigente"]), "papel_vencido");
  assert.equal(motivo("observado", ["funcion_cubre_faena"]), "contrato_por_corregir");
  assert.equal(motivo("no_apto", ["sueldo_minimo"]), "papeles_no_en_regla");
});

test("con dos asignaciones basta una que lo deje entrar", () => {
  assert.deepEqual(decidirEntreVarias([{ ...ESTADO, ingreso: "pendiente" }, ESTADO], HOY), { entra: true });
});

test("la respuesta habla como control por radio y trae una salida", () => {
  const no = responder.noAutorizado("Sergio Valdés Orellana", "Pinturas Soto", "falta_firma");
  assert.equal(no, "Portería, aquí control. Negativo, Sergio Valdés no puede entrar: le falta firmar un papel. Ya le avisé a Pinturas Soto. Que espere ahí. Cambio.");
  assert.match(responder.noAutorizado("Diego Contreras Lillo", "Pinturas Soto", "falta_aprobar_ingreso"), /Ya le avisé a la constructora\./);
  assert.equal(
    responder.autorizado("Sergio Valdés Orellana", "Pinturas Soto", "9:02"),
    "Portería, aquí control. Afirmativo, Sergio Valdés, de Pinturas Soto, puede pasar. Quedó registrado a las nueve y dos. Cambio.",
  );
  assert.match(responder.noEncontrado(), /Pídale el carnet/);
  assert.match(responder.varias(2, ["Pinturas Soto", "Enfierraduras Maipo"]), /Tengo dos con ese nombre, de Pinturas Soto y Enfierraduras Maipo/);
  // Nunca dice «autorizado» ni «autorizada»: no supone el género.
  for (const texto of [no, responder.autorizado("Rosa Cárdenas Vidal", "Pinturas Soto", "8:00")]) assert.doesNotMatch(texto, /autorizad/);
});

test("dice las horas y los nombres como se dicen por radio", () => {
  assert.equal(horaDicha("9:02"), "las nueve y dos");
  assert.equal(horaDicha("13:30"), "la una y media");
  assert.equal(horaDicha("8:00"), "las ocho en punto");
  assert.equal(horaDicha("12:15"), "las doce y cuarto");
  assert.equal(horaDicha("17:41"), "las cinco y cuarenta y una");
  assert.equal(nombreDicho("Sergio Valdés Orellana"), "Sergio Valdés");
  assert.equal(nombreDicho("Rosa Elena Muñoz Tapia"), "Rosa Muñoz");
});

test("el audio grabado del guion sirve a cualquier hora", () => {
  const a = responder.autorizado("Sergio Valdés Orellana", "Pinturas Soto", "9:02");
  const b = responder.autorizado("Sergio Valdés Orellana", "Pinturas Soto", "16:47");
  assert.equal(claveDeAudio(a), claveDeAudio(b));
});

test("si el aviso no quedó guardado, control no dice que avisó", () => {
  const no = responder.noAutorizado("Sergio Valdés Orellana", "Pinturas Soto", "falta_firma", false);
  assert.doesNotMatch(no, /Ya le avisé/);
  assert.match(no, /avísele usted a Pinturas Soto/);
  assert.doesNotMatch(responder.noRegistrado(false), /Ya le avisé/);
});
