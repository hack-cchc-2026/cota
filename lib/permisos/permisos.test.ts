import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { db } from "@/lib/db";
import { consultarEntrada, habilitadosDeLaObra } from "@/lib/dia";
import { vencimientos } from "@/lib/vencimientos";
import { alcance, colegasDe, puede, type Quien } from "./index";

// Corre contra los datos de la demo: antes hay que cargar la base con `pnpm db:seed`.

const administrador: Quien = { tipo: "usuario", usuarioId: "administrador", rol: "administrador_obra", empresaId: "andes" };
const administrativo: Quien = { tipo: "usuario", usuarioId: "administrativo", rol: "administrativo_obra", empresaId: "andes" };
const soto: Quien = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Quien = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };
const carlos: Quien = { tipo: "trabajador", trabajadorId: "caso-01" };

const PRUEBA = "prueba-permisos";
const LIBRO = "prueba-permisos-libro";

before(async () => {
  await limpiar();
  await db.datosContratacion.create({ data: { id: PRUEBA, trabajadorId: "caso-01", afp: "Inventada" } });
  await db.propuesta.create({
    data: { id: PRUEBA, tipo: "multa", obraId: "torre-b", contratoMarcoId: "marco-pintura", monto: 80000, fundamento: "Prueba" },
  });
  // Un archivo de asistencia de toda la obra y el libro de Pinturas Soto, cada uno con una
  // marca de alguien que no está habilitado.
  await db.documento.create({
    data: { id: PRUEBA, obraId: "torre-b", tipo: "asistencia", nombre: "Control biométrico de prueba" },
  });
  await db.documento.create({
    data: { id: LIBRO, obraId: "torre-b", contratoMarcoId: "marco-pintura", tipo: "asistencia", nombre: "Libro de prueba" },
  });
  // Dos borradores del agente para Carlos: uno sin enviar y otro que su empleador ya envió a firma.
  const borrador = { obraId: "torre-b", asignacionId: "asignacion-01", tipo: "anexo" as const, origen: "redactado" as const, texto: "Prueba" };
  await db.documento.createMany({
    data: [
      { ...borrador, id: `${PRUEBA}-borrador`, nombre: "Borrador sin enviar" },
      { ...borrador, id: `${PRUEBA}-a-firma`, nombre: "Borrador enviado a firma", enviadoAFirmaEn: new Date() },
    ],
  });
  await db.aviso.create({
    data: { id: PRUEBA, tipo: "aviso", obraId: "torre-b", contratoMarcoId: "marco-pintura", paraEmpresaId: "soto", asunto: "Prueba", texto: "Prueba" },
  });
  await db.bitacora.create({
    data: { id: PRUEBA, obraId: "torre-b", actor: "trabajador", trabajadorId: "caso-01", accion: "enviar_solicitud", asignacionId: "asignacion-01" },
  });
  await db.aviso.create({
    data: { id: `${PRUEBA}-objetado`, clave: `objetado:${PRUEBA}`, tipo: "aviso", obraId: "torre-b", contratoMarcoId: "marco-pintura", paraEmpresaId: "soto", asunto: "Prueba", texto: "Prueba" },
  });
  const marca = { obraId: "torre-b", fecha: new Date("2026-09-16"), enFicha: false, enAsistencia: true };
  await db.registroDia.createMany({
    data: [
      { ...marca, id: PRUEBA, rut: "11111111-1", nombre: "Marca del control", asistenciaDocumentoId: PRUEBA },
      { ...marca, id: LIBRO, rut: "22222222-2", nombre: "Marca del libro", asistenciaDocumentoId: LIBRO },
      { ...marca, id: `${PRUEBA}-carlos`, rut: "15326748-0", nombre: "Carlos Fuentes Araya", asignacionId: "asignacion-01", asistenciaDocumentoId: PRUEBA },
    ],
  });
});

async function limpiar() {
  await db.caso.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.bitacora.deleteMany({ where: { id: PRUEBA } });
  await db.aviso.deleteMany({ where: { id: { in: [PRUEBA, `${PRUEBA}-objetado`] } } });
  await db.datosContratacion.deleteMany({ where: { id: PRUEBA } });
  await db.propuesta.deleteMany({ where: { id: PRUEBA } });
  await db.registroDia.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.documento.deleteMany({ where: { id: { startsWith: PRUEBA } } });
}

after(async () => {
  await limpiar();
  await db.$disconnect();
});

const ids = (filas: { id: string }[]) => filas.map((fila) => fila.id).sort();

test("un contratista ve solo sus contratos marco y su gente", async () => {
  const ver = alcance(soto);
  assert.deepEqual(ids(await db.contratoMarco.findMany({ where: ver.contratosMarco })), ["marco-pintura"]);
  const trabajadores = await db.trabajador.findMany({ where: ver.trabajadores });
  assert.equal(trabajadores.length, 23);
  assert.ok(trabajadores.every((trabajador) => trabajador.contratistaId === "soto"));
  assert.deepEqual(ids(await db.obra.findMany({ where: ver.obras })), ["torre-b"]);
  assert.deepEqual(ids(await db.empresa.findMany({ where: ver.empresas })), ["andes", "soto"]);
});

test("un contratista no ve nada de otro, aunque lo pida por su id", async () => {
  const ver = alcance(maipo);
  // Maipo trabaja también en Condominio Los Aromos: ve a su gente de las dos obras y a nadie más.
  assert.deepEqual(ids(await db.trabajador.findMany({ where: ver.trabajadores })), [
    "aromos-1",
    "aromos-2",
    "aromos-3",
    "maipo-1",
    "maipo-2",
  ]);
  assert.equal(await db.trabajador.findFirst({ where: { AND: [{ id: "caso-01" }, ver.trabajadores] } }), null);
  assert.equal(await db.asignacion.findFirst({ where: { AND: [{ id: "asignacion-01" }, ver.asignaciones] } }), null);
  assert.equal(await db.contratoMarco.findFirst({ where: { AND: [{ id: "marco-pintura" }, ver.contratosMarco] } }), null);
  const enTorreB = { obraId: "torre-b" };
  assert.equal(await db.documento.count({ where: { AND: [enTorreB, ver.documentos] } }), 0);
  assert.equal(await db.hallazgo.count({ where: { AND: [enTorreB, ver.hallazgos] } }), 0);
  assert.equal(await db.propuesta.count({ where: { AND: [enTorreB, ver.propuestas] } }), 0);
  assert.equal(await db.documento.count({ where: { AND: [{ contratoMarco: { contratistaId: { not: "maipo" } } }, ver.documentos] } }), 0);
  assert.equal(await db.datosContratacion.count({ where: ver.datosContratacion }), 0);
  assert.deepEqual(ids(await db.empresa.findMany({ where: ver.empresas })), ["andes", "maipo"]);
});

test("la constructora ve a todos los contratistas de su obra", async () => {
  // Rodrigo está puesto también en Condominio Los Aromos; el administrativo, solo en Torre B.
  assert.deepEqual(ids(await db.obra.findMany({ where: alcance(administrador).obras })), ["aromos", "torre-b"]);
  assert.deepEqual(ids(await db.obra.findMany({ where: alcance(administrativo).obras })), ["torre-b"]);
  assert.equal(await db.trabajador.count({ where: { AND: [{ id: { startsWith: "aromos-" } }, alcance(administrativo).trabajadores] } }), 0);
  const enTorreB = { obraId: "torre-b" };
  for (const quien of [administrador, administrativo]) {
    const ver = alcance(quien);
    assert.equal(await db.contratoMarco.count({ where: { AND: [enTorreB, ver.contratosMarco] } }), 2);
    // Los 13 de la carga menos el invitado, que todavía no es trabajador de nadie.
    assert.equal(
      await db.trabajador.count({ where: { AND: [{ asignaciones: { some: { contratoMarco: enTorreB } } }, ver.trabajadores] } }),
      24,
    );
    assert.equal(await db.hallazgo.count({ where: { AND: [enTorreB, ver.hallazgos] } }), 7);
  }
});

test("la constructora no ve en la bitácora que el trabajador mandó su solicitud", async () => {
  const laFila = { id: PRUEBA };
  assert.equal(await db.bitacora.count({ where: { AND: [laFila, alcance(administrador).bitacora] } }), 0);
  assert.equal(await db.bitacora.count({ where: { AND: [laFila, alcance(administrativo).bitacora] } }), 0);
  assert.equal(await db.bitacora.count({ where: { AND: [laFila, alcance(soto).bitacora] } }), 0);
});

test("la constructora no ve a quien solo postuló ni lo que el trabajador le escribió a su empleador", async () => {
  const invitado = { id: "asignacion-invitado" };
  for (const quien of [administrador, administrativo]) {
    const ver = alcance(quien);
    assert.equal(await db.asignacion.count({ where: { AND: [invitado, ver.asignaciones] } }), 0);
    assert.equal(await db.trabajador.count({ where: { AND: [{ asignaciones: { some: invitado } }, ver.trabajadores] } }), 0);
    assert.equal(await db.aviso.count({ where: { AND: [{ id: `${PRUEBA}-objetado` }, ver.avisos] } }), 0);
    // Un aviso corriente al contratista, sin clave, sí lo ve.
    assert.equal(await db.aviso.count({ where: { AND: [{ id: PRUEBA }, ver.avisos] } }), 1);
  }
  assert.equal(await db.asignacion.count({ where: { AND: [invitado, alcance(soto).asignaciones] } }), 1);
  assert.equal(await db.aviso.count({ where: { AND: [{ id: `${PRUEBA}-objetado` }, alcance(soto).avisos] } }), 1);
});

test("la constructora no ve la solicitud ni los datos de previsión, salud y banco", async () => {
  const ver = alcance(administrador);
  assert.equal(await db.datosContratacion.count({ where: ver.datosContratacion }), 0);
  assert.equal(await db.solicitud.count({ where: ver.solicitudes }), 0);
  assert.equal(await db.datosContratacion.count({ where: alcance(soto).datosContratacion }), 1);
});

test("el comprobante de una ausencia es entre el trabajador y su empleador", async () => {
  const datos = { clase: "licencia", desde: "2026-12-14", hasta: "2026-12-15", folio: "1", motivo: "", detalle: "", conGoce: null, dias: 2, ojo: [] };
  const ausencia = { obraId: "torre-b", contratoMarcoId: "marco-pintura", asignacionId: "asignacion-01", tipo: "otro" as const, papel: "ausencia", origen: "redactado" as const, nombre: "Prueba", texto: "Prueba" };
  const id = (que: string) => `${PRUEBA}-ausencia-${que}`;
  await db.documento.createMany({
    data: [
      { ...ausencia, id: id("sin-enviar"), clasificacion: datos },
      { ...ausencia, id: id("enviada"), clasificacion: datos, enviadoAFirmaEn: new Date() },
      { ...ausencia, id: id("registrada"), clasificacion: { ...datos, registradaEn: "2026-12-14T12:00:00Z" } },
    ],
  });
  await db.aviso.create({ data: { id: id("aviso"), clave: `ausencia:${PRUEBA}`, tipo: "aviso", obraId: "torre-b", contratoMarcoId: "marco-pintura", paraEmpresaId: "soto", asunto: "Prueba", texto: "Prueba" } });
  try {
    const los = async (quien: Quien) => ids(await db.documento.findMany({ where: { AND: [{ id: { startsWith: id("") } }, alcance(quien).documentos] } }));
    const avisos = (quien: Quien) => db.aviso.count({ where: { AND: [{ id: id("aviso") }, alcance(quien).avisos] } });
    for (const quien of [administrador, administrativo, maipo]) {
      assert.deepEqual(await los(quien), []);
      assert.equal(await avisos(quien), 0);
    }
    assert.equal((await los(soto)).length, 3);
    assert.equal(await avisos(soto), 1);
    assert.deepEqual(await los(carlos), [id("enviada"), id("registrada")]);
    assert.equal(puede(soto, "registrar_ausencia"), true);
    assert.equal(puede(administrador, "registrar_ausencia"), false);
  } finally {
    await db.aviso.deleteMany({ where: { id: id("aviso") } });
    await db.documento.deleteMany({ where: { id: { startsWith: id("") } } });
  }
});

test("alguien de la constructora que no está puesto en la obra no la ve", async () => {
  const ver = alcance({ ...administrador, usuarioId: "otro-administrador" });
  assert.equal(await db.obra.count({ where: ver.obras }), 0);
  assert.equal(await db.trabajador.count({ where: ver.trabajadores }), 0);
  assert.equal(await db.documento.count({ where: ver.documentos }), 0);
});

test("cada contratista ve su libro de asistencia entero y la constructora los ve todos", async () => {
  const documento = (quien: Quien, id: string) =>
    db.documento.findFirst({ where: { AND: [{ id }, alcance(quien).documentos] } });
  const marcas = async (quien: Quien) =>
    ids(await db.registroDia.findMany({ where: { AND: [{ id: { startsWith: PRUEBA } }, alcance(quien).registrosDia] } }));

  // Su libro: el documento y todas sus marcas, también la de alguien que no está habilitado.
  assert.ok(await documento(soto, LIBRO));
  assert.equal(await documento(maipo, LIBRO), null);
  // El archivo de toda la obra: no lo abre, pero ve la marca de su trabajador.
  assert.equal(await documento(soto, PRUEBA), null);
  assert.deepEqual(await marcas(soto), [`${PRUEBA}-carlos`, LIBRO]);
  assert.deepEqual(await marcas(maipo), []);

  for (const quien of [administrativo, administrador]) {
    assert.ok(await documento(quien, PRUEBA));
    assert.ok(await documento(quien, LIBRO));
    assert.equal((await marcas(quien)).length, 3);
  }
  assert.equal(await documento(carlos, LIBRO), null);
  assert.deepEqual(await marcas(carlos), [`${PRUEBA}-carlos`]);
});

test("una sanción propuesta la ve el contratista recién cuando fue aprobada", async () => {
  const pedir = (quien: Quien) =>
    db.propuesta.findFirst({ where: { AND: [{ id: PRUEBA }, alcance(quien).propuestas] } });
  assert.ok(await pedir(administrador));
  assert.equal(await pedir(soto), null);
  await db.propuesta.update({ where: { id: PRUEBA }, data: { estado: "aprobada" } });
  assert.ok(await pedir(soto));
  assert.equal(await pedir(maipo), null);
});

test("un trabajador ve solo su carpeta", async () => {
  const ver = alcance(carlos);
  assert.deepEqual(ids(await db.trabajador.findMany({ where: ver.trabajadores })), ["caso-01"]);
  assert.deepEqual(ids(await db.asignacion.findMany({ where: ver.asignaciones })), ["asignacion-01"]);
  const documentos = await db.documento.findMany({ where: { AND: [ver.documentos, { NOT: { id: { startsWith: PRUEBA } } }] } });
  assert.equal(documentos.length, 4);
  assert.ok(documentos.every((documento) => documento.asignacionId === "asignacion-01"));
  assert.equal(await db.contratoMarco.count({ where: ver.contratosMarco }), 0);
  assert.equal(await db.hallazgo.count({ where: ver.hallazgos }), 0);
  assert.equal(await db.datosContratacion.count({ where: ver.datosContratacion }), 1);
  assert.deepEqual(ids(await db.empresa.findMany({ where: ver.empresas })), ["andes", "soto"]);
});

test("un trabajador ve un borrador del agente recién cuando su empleador lo envió a firma", async () => {
  const suyos = ids(await db.documento.findMany({ where: { AND: [{ id: { startsWith: PRUEBA } }, alcance(carlos).documentos] } }));
  assert.deepEqual(suyos, [`${PRUEBA}-a-firma`]);
  // Su empleador ve los dos.
  assert.equal(await db.documento.count({ where: { AND: [{ origen: "redactado", id: { startsWith: PRUEBA } }, alcance(soto).documentos] } }), 2);
});

test("un aviso a un contratista no lo ve otro contratista ni el trabajador", async () => {
  const lo = (quien: Quien) => db.aviso.count({ where: { AND: [{ id: PRUEBA }, alcance(quien).avisos] } });
  assert.equal(await lo(soto), 1);
  assert.equal(await lo(maipo), 0);
  assert.equal(await lo(carlos), 0);
  // La constructora ve que se le avisó a su contratista.
  assert.equal(await lo(administrador), 1);
});

test("el agente queda limitado a la parte y a la obra por cuenta de las que actúa", async () => {
  const porMaipo = alcance({ tipo: "parte", rol: "contratista", empresaId: "maipo", obraId: "torre-b" });
  assert.deepEqual(ids(await db.contratoMarco.findMany({ where: porMaipo.contratosMarco })), ["marco-enfierradura"]);
  assert.equal(await db.asignacion.findFirst({ where: { AND: [{ id: "asignacion-01" }, porMaipo.asignaciones] } }), null);

  const porAndes = alcance({ tipo: "parte", rol: "mandante", empresaId: "andes", obraId: "torre-b" });
  assert.equal(await db.contratoMarco.count({ where: porAndes.contratosMarco }), 2);

  // Una empresa que dice ser mandante de una obra que no es suya no ve nada.
  const impostor = alcance({ tipo: "parte", rol: "mandante", empresaId: "maipo", obraId: "torre-b" });
  assert.equal(await db.contratoMarco.count({ where: impostor.contratosMarco }), 0);
  const otraObra = alcance({ tipo: "parte", rol: "contratista", empresaId: "soto", obraId: "otra-obra" });
  assert.equal(await db.asignacion.count({ where: otraObra.asignaciones }), 0);
});

test("la puerta y los vencimientos respetan el alcance de quien pregunta", async () => {
  const [entrada] = (await consultarEntrada(alcance(administrativo), "15.326.748-0")) ?? [];
  assert.equal(entrada?.nombre, "Carlos Fuentes Araya");
  assert.equal(entrada?.entra, true);
  // Con el alcance de otro contratista, la misma pregunta no encuentra a nadie.
  assert.deepEqual(await consultarEntrada(alcance(maipo), "15.326.748-0"), []);
  assert.equal(await consultarEntrada(alcance(administrativo), "15.326.748-1"), null);
  // Por nombre, sin tildes ni mayúsculas; con menos de tres letras no se busca.
  const porNombre = (await consultarEntrada(alcance(administrativo), "fuentes carlos")) ?? [];
  assert.deepEqual(porNombre.map(({ nombre }) => nombre), ["Carlos Fuentes Araya"]);
  assert.deepEqual(await consultarEntrada(alcance(maipo), "fuentes carlos"), []);
  assert.equal(await consultarEntrada(alcance(administrativo), "ca"), null);

  const porAndes = alcance({ tipo: "parte", rol: "mandante", empresaId: "andes", obraId: "torre-b" });
  const habilitados = await habilitadosDeLaObra(porAndes, "torre-b", "2026-12-01");
  assert.ok(habilitados.some(({ rut }) => rut === "15326748-0"));
  const impostor = alcance({ tipo: "parte", rol: "mandante", empresaId: "maipo", obraId: "torre-b" });
  assert.deepEqual(await habilitadosDeLaObra(impostor, "torre-b", "2026-12-01"), []);

  const deSoto = await vencimientos(alcance(soto));
  assert.ok(deSoto.length > 0 && deSoto.every(({ contratista }) => contratista === "Pinturas Soto Limitada"));
  assert.ok((await vencimientos(alcance(maipo))).every(({ contratista }) => contratista !== "Pinturas Soto Limitada"));
  // Un trabajador solo alcanza lo suyo: nunca el contrato marco ni el contrato de un compañero.
  assert.ok((await vencimientos(alcance(carlos))).every(({ quien }) => quien === "Carlos Fuentes Araya"));
});

test("a una obra nueva solo se puede poner gente de la propia constructora", async () => {
  const colegas = await db.usuario.findMany({ where: colegasDe(administrador), select: { id: true } });
  assert.deepEqual(colegas.map(({ id }) => id).sort(), ["administrador", "administrador-aromos", "administrativo"]);
  assert.equal(await db.usuario.count({ where: colegasDe(soto) }), 0);
  assert.equal(await db.usuario.count({ where: colegasDe(carlos) }), 0);
});

test("cada rol puede hacer solo lo suyo", () => {
  assert.ok(puede(administrativo, "aprobar_ingreso"));
  assert.ok(!puede(administrador, "aprobar_ingreso"));
  assert.ok(!puede(soto, "aprobar_ingreso"));
  assert.ok(puede(soto, "cargar_trabajador"));
  assert.ok(puede(administrador, "decidir_sancion"));
  assert.ok(!puede(administrativo, "decidir_sancion"));
  assert.ok(!puede(carlos, "confirmar_reglas"));
  assert.ok(puede(soto, "confirmar_reglas") && puede(administrador, "confirmar_reglas"));
  assert.ok(!puede(administrativo, "confirmar_reglas"));
  assert.ok(puede(soto, "enviar_a_firma"));
  assert.ok(!puede(administrador, "enviar_a_firma") && !puede(administrativo, "enviar_a_firma"));
  assert.ok(puede(administrativo, "conectar_asistencia") && !puede(soto, "conectar_asistencia"));
  assert.ok(puede(administrador, "agregar_contratista") && !puede(administrativo, "agregar_contratista"));
  assert.ok(puede(administrador, "crear_obra") && !puede(administrativo, "crear_obra") && !puede(soto, "crear_obra"));
  assert.ok(puede(administrativo, "reintentar_evento") && !puede(soto, "reintentar_evento"));
  assert.ok(puede(administrativo, "responder_reclamo") && !puede(soto, "responder_reclamo") && !puede(carlos, "responder_reclamo"));
  assert.ok(puede(administrador, "retirar_criterio"));
  assert.ok(!puede(administrativo, "retirar_criterio") && !puede(soto, "retirar_criterio"));
  assert.ok(!puede({ tipo: "parte", rol: "mandante", empresaId: "andes", obraId: "torre-b" }, "aprobar_ingreso"));
});

test("un caso lo ve la constructora, el contratista dueño y el trabajador solo si trae texto para él", async () => {
  const { casosDe } = await import("@/lib/casos");
  const comun = {
    tipo: "contrato_por_vencer",
    estado: "esperando_aprobacion",
    obraId: "torre-b",
    contratoMarcoId: "marco-pintura",
    asignacionId: "asignacion-01",
    titulo: "Prueba",
    quePasa: "Prueba",
    consecuencia: "Prueba",
    propuesta: { accion: "enviar_a_firma", resumen: "Prueba", decide: "contratista", documentoId: null },
    textoAdministrativo: "para la constructora",
    textoContratista: "para el contratista",
    evidencias: [],
  } as const;
  await db.caso.create({
    data: {
      ...comun,
      id: `${PRUEBA}-con`,
      clave: `${PRUEBA}-con`,
      textoTrabajador: "para el trabajador",
      pasos: { create: { texto: "Luis rechazó la propuesta: «motivo del empleador»", actor: "persona" } },
    },
  });
  await db.caso.create({ data: { ...comun, id: `${PRUEBA}-sin`, clave: `${PRUEBA}-sin` } });
  const deLaPrueba = async (quien: Quien) => (await casosDe(quien)).filter((caso) => caso.id.startsWith(PRUEBA));

  const paraLaConstructora = await deLaPrueba(administrativo);
  assert.equal(paraLaConstructora.length, 2);
  assert.ok(paraLaConstructora.every((caso) => caso.texto === "para la constructora" && !caso.puedeDecidir));
  const paraSoto = await deLaPrueba(soto);
  assert.equal(paraSoto.length, 2);
  assert.ok(paraSoto.every((caso) => caso.texto === "para el contratista" && caso.puedeDecidir));
  assert.equal((await deLaPrueba(maipo)).length, 0);
  const paraCarlos = await deLaPrueba(carlos);
  assert.deepEqual(paraCarlos.map((caso) => [caso.id, caso.texto, caso.propuesta]), [[`${PRUEBA}-con`, "para el trabajador", null]]);
  assert.deepEqual(paraCarlos[0]?.pasos, []);
  assert.equal(paraSoto.find((caso) => caso.id === `${PRUEBA}-con`)?.pasos.length, 1);
});

const portero: Quien = { tipo: "usuario", usuarioId: "portero", rol: "portero", empresaId: "andes" };

test("el portero ve quién está cargado en su obra y nada más", async () => {
  const ver = alcance(portero);
  assert.deepEqual(ids(await db.obra.findMany({ where: ver.obras })), ["torre-b"]);
  const suyas = await db.asignacion.findMany({ where: ver.asignaciones, select: { contratoMarco: { select: { obraId: true } } } });
  assert.ok(suyas.length > 0 && suyas.every((a) => a.contratoMarco.obraId === "torre-b"));
  // Ni documentos, ni contratos, ni casos, ni avisos, ni sanciones, ni la bitácora.
  assert.equal(await db.documento.count({ where: ver.documentos }), 0);
  assert.equal(await db.contratoMarco.count({ where: ver.contratosMarco }), 0);
  assert.equal(await db.hallazgo.count({ where: ver.hallazgos }), 0);
  assert.equal(await db.caso.count({ where: ver.casos }), 0);
  assert.equal(await db.aviso.count({ where: ver.avisos }), 0);
  assert.equal(await db.propuesta.count({ where: ver.propuestas }), 0);
  assert.equal(await db.bitacora.count({ where: ver.bitacora }), 0);
  assert.equal(await db.registroDia.count({ where: ver.registrosDia }), 0);
  assert.equal(await db.cierreMes.count({ where: ver.cierresMes }), 0);
  assert.equal(await db.datosContratacion.count({ where: ver.datosContratacion }), 0);
});

test("un portero que no está puesto en la obra no ve a nadie", async () => {
  const otro: Quien = { ...portero, usuarioId: "administrador" };
  assert.equal(await db.asignacion.count({ where: alcance({ ...otro, usuarioId: "no-existe" }).asignaciones }), 0);
});

test("el portero solo puede preguntar en la puerta", () => {
  assert.ok(puede(portero, "consultar_porteria"));
  assert.ok(puede(administrativo, "consultar_porteria") && puede(administrador, "consultar_porteria"));
  assert.ok(!puede(soto, "consultar_porteria") && !puede(carlos, "consultar_porteria"));
  for (const accion of ["aprobar_ingreso", "cargar_asistencia", "decidir_caso", "corregir_veredicto", "decidir_sancion"] as const) {
    assert.ok(!puede(portero, accion), accion);
  }
  assert.equal(colegasDe(portero).id !== undefined, true);
});
