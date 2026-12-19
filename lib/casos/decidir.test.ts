import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db } from "@/lib/db";
import type { Quien } from "@/lib/permisos";
import { aprobarPropuesta, observarCaso, rechazarPropuesta, RechazoDeCaso } from "./decidir";
import { casoDe } from "./index";
import { alcance } from "@/lib/permisos";

// Necesita la base con los datos inventados (`pnpm db:seed`).
type Usuario = Extract<Quien, { tipo: "usuario" }>;
const soto: Usuario = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Usuario = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };
const administrativo: Usuario = { tipo: "usuario", usuarioId: "administrativo", rol: "administrativo_obra", empresaId: "andes" };
const PRUEBA = "prueba-decidir";

async function limpiar() {
  await db.bitacora.deleteMany({ where: { entrada: { path: ["casoId"], string_starts_with: PRUEBA } } });
  await db.bitacora.deleteMany({ where: { entrada: { path: ["documentoId"], string_starts_with: PRUEBA } } });
  await db.evento.deleteMany({ where: { tipo: "mediacion", datos: { path: ["casoId"], string_starts_with: PRUEBA } } });
  await db.correccion.deleteMany({ where: { casoId: { startsWith: PRUEBA } } });
  await db.caso.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.propuesta.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.aviso.deleteMany({ where: { clave: { startsWith: `a-firma:${PRUEBA}` } } });
  await db.firmaElectronica.deleteMany({ where: { documentoId: { startsWith: PRUEBA } } });
  await db.documento.deleteMany({ where: { id: { startsWith: PRUEBA } } });
}

async function casoConBorrador(sufijo: string, texto = "Anexo de prórroga inventado.") {
  const id = `${PRUEBA}-${sufijo}`;
  const referencia = { obraId: "torre-b", contratoMarcoId: "marco-pintura", asignacionId: "asignacion-01" };
  await db.documento.create({
    data: { ...referencia, id, tipo: "anexo", origen: "redactado", nombre: "Anexo de prórroga", texto },
  });
  await db.propuesta.create({ data: { ...referencia, id, tipo: "envio_a_firma", fundamento: "Prueba", documentoId: id } });
  await db.caso.create({
    data: {
      ...referencia,
      id,
      clave: id,
      tipo: "contrato_por_vencer",
      estado: "esperando_aprobacion",
      titulo: "Prueba",
      quePasa: "Prueba",
      consecuencia: "Prueba",
      propuesta: { accion: "enviar_a_firma", resumen: "Enviar el anexo a firma", decide: "contratista", documentoId: id },
      propuestaId: id,
      textoAdministrativo: "Prueba",
      textoContratista: "Prueba",
      evidencias: [],
    },
  });
  return id;
}

const falla = (esperada: string) => (error: unknown) => error instanceof RechazoDeCaso && error.falla === esperada;

before(limpiar);
after(async () => {
  await limpiar();
  await db.$disconnect();
});

test("aprobar envía el borrador a firma y el caso espera la firma con plazo; no se decide dos veces", async () => {
  const id = await casoConBorrador("aprobar");
  await assert.rejects(aprobarPropuesta(administrativo, "Marcela", id), falla("no_te_toca"));
  await assert.rejects(aprobarPropuesta(maipo, "Andrés", id), falla("no_existe"));
  await aprobarPropuesta(soto, "Luis Soto", id);

  const caso = await db.caso.findUniqueOrThrow({ where: { id }, include: { pasos: true, decision: true } });
  assert.equal(caso.estado, "esperando_respuesta");
  assert.equal(caso.cerradoEn, null);
  assert.ok(caso.plazo && caso.plazo > new Date());
  assert.match(caso.siguientePaso ?? "", /^Firma de /);
  assert.equal(caso.decision?.estado, "aprobada");
  assert.equal(caso.pasos.length, 1);
  assert.equal(caso.pasos[0].actor, "persona");
  const documento = await db.documento.findUniqueOrThrow({ where: { id }, include: { firmas: true } });
  assert.ok(documento.enviadoAFirmaEn);
  assert.equal(documento.firmas.length, 1);
  assert.equal(await db.aviso.count({ where: { clave: `a-firma:${id}` } }), 1);

  await assert.rejects(aprobarPropuesta(soto, "Luis Soto", id), falla("ya_decidido"));
});

test("un borrador con espacios por llenar no sale a firma y el caso sigue esperando", async () => {
  const id = await casoConBorrador("espacios", "Se prorroga hasta el ______.");
  await assert.rejects(aprobarPropuesta(soto, "Luis Soto", id), falla("faltan_espacios"));
  assert.equal((await db.caso.findUniqueOrThrow({ where: { id } })).estado, "esperando_aprobacion");
});

test("rechazar pide motivo, lo deja como criterio de la obra y reabre el caso", async () => {
  const id = await casoConBorrador("rechazar");
  await assert.rejects(rechazarPropuesta(soto, "Luis Soto", id, "no"), falla("falta_motivo"));
  await rechazarPropuesta(soto, "Luis Soto", id, "A esta persona no se le renueva: termina con la faena del piso 4.");

  const caso = await db.caso.findUniqueOrThrow({ where: { id }, include: { pasos: true, decision: true, criterios: true } });
  assert.equal(caso.estado, "abierto");
  assert.equal(caso.decision?.estado, "rechazada");
  assert.equal(caso.pasos.length, 2);
  assert.equal(caso.criterios.length, 1);
  assert.equal(caso.criterios[0].regla, "contrato_por_vencer");
  assert.equal((await db.documento.findUniqueOrThrow({ where: { id } })).enviadoAFirmaEn, null);
});

test("pedir la revisión de una desvinculación deja un solo evento y no toca al trabajador", async () => {
  const { pedirRevisionDeDesvinculacion } = await import("./desvincular");
  const pedido = { causal: "necesidades_empresa", fechaTermino: "2027-01-15", hechos: "Bajó el trabajo de pintura interior." };
  const eventos = () =>
    db.evento.findMany({ where: { tipo: "revision_de_desvinculacion", datos: { path: ["asignacionId"], equals: "asignacion-04" } } });
  await db.evento.deleteMany({ where: { id: { in: (await eventos()).map(({ id }) => id) } } });

  await assert.rejects(pedirRevisionDeDesvinculacion(maipo, "asignacion-04", pedido), falla("no_existe"));
  await assert.rejects(pedirRevisionDeDesvinculacion(soto, "asignacion-04", { ...pedido, causal: "porque sí" }), falla("falta_causal"));
  await assert.rejects(pedirRevisionDeDesvinculacion(soto, "asignacion-04", { ...pedido, fechaTermino: "2026-01-01" }), falla("fecha_de_termino"));
  await assert.rejects(pedirRevisionDeDesvinculacion(soto, "asignacion-04", { ...pedido, hechos: "no" }), falla("faltan_hechos"));
  await pedirRevisionDeDesvinculacion(soto, "asignacion-04", pedido);
  await assert.rejects(pedirRevisionDeDesvinculacion(soto, "asignacion-04", pedido), falla("revision_en_curso"));

  const [evento] = await eventos();
  assert.equal((await eventos()).length, 1);
  assert.equal(evento?.porCuentaDeRol, "contratista");
  assert.equal((await db.asignacion.findUniqueOrThrow({ where: { id: "asignacion-04" } })).ingreso, "aprobado");
  await db.evento.deleteMany({ where: { id: evento!.id } });
  await db.bitacora.deleteMany({ where: { accion: "pedir_desvinculacion", asignacionId: "asignacion-04" } });
});

test("al mediar, cada parte lee solo su texto y el agente recibe lo que va para la otra", async () => {
  const id = await casoConBorrador("mediar");
  const motivo = "No nos alcanza la caja para prorrogar cuatro meses.";
  const contrapropuesta = "Prorrogar solo 30 días, hasta terminar el piso 4.";
  await rechazarPropuesta(soto, "Luis Soto", id, motivo, contrapropuesta);
  await assert.rejects(observarCaso(soto, "Luis Soto", id, "Una observación del contratista."), falla("no_existe"));
  await assert.rejects(observarCaso(administrativo, "Ana", id, "no"), falla("falta_observacion"));
  await observarCaso(administrativo, "Ana Rojas", id, "El anexo tiene que traer la fecha de término escrita.");

  const textos = async (quien: Usuario) => ((await casoDe(quien, id))?.pasos ?? []).map(({ texto }) => texto).join("\n");
  const [suyo, delOtro] = [await textos(soto), await textos(administrativo)];
  assert.ok(suyo.includes(motivo));
  assert.ok(suyo.includes(contrapropuesta));
  assert.ok(!delOtro.includes(motivo));
  assert.ok(delOtro.includes(contrapropuesta));
  assert.ok(suyo.includes("fecha de término escrita") && delOtro.includes("fecha de término escrita"));

  const eventos = await db.evento.findMany({
    where: { tipo: "mediacion", datos: { path: ["casoId"], equals: id } },
    orderBy: { creadoEn: "asc" },
  });
  assert.deepEqual(eventos.map(({ porCuentaDeRol }) => porCuentaDeRol), ["contratista", "mandante"]);
  assert.ok(!JSON.stringify(eventos[0].datos).includes(motivo));

  // Tampoco le llega por los criterios de la obra ni por la bitácora.
  const ver = alcance(administrativo);
  const criterios = await db.correccion.findMany({ where: { AND: [{ casoId: id }, ver.correcciones] } });
  assert.equal(criterios.length, 0);
  const bitacora = await db.bitacora.findMany({ where: { AND: [{ entrada: { path: ["casoId"], equals: id } }, ver.bitacora] } });
  assert.ok(!JSON.stringify(bitacora).includes(motivo));
  assert.ok(bitacora.some(({ accion }) => accion === "observar_caso"));
});
