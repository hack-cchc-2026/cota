import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { actuarPorPermiso } from "@/agente/autonomia";
import { abrirContexto } from "@/agente/contexto";
import { aprobarPropuesta, rechazarPropuesta } from "@/lib/casos/decidir";
import { db } from "@/lib/db";
import type { Quien } from "@/lib/permisos";
import type { Evento } from "@/lib/tipos";
import { darPermiso, declinarPermiso, ofertasPara, permisoVigente, permisosVigentes, quitarPermiso, RechazoDePermiso } from ".";

// Necesita la base con los datos inventados (`pnpm db:seed`). Usa su propio contrato marco
// inventado, para no cambiar lo que se ve en la demo.
type Usuario = Extract<Quien, { tipo: "usuario" }>;
const soto: Usuario = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Usuario = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };
const administrador: Usuario = { tipo: "usuario", usuarioId: "administrador", rol: "administrador_obra", empresaId: "andes" };
const PRUEBA = "prueba-autonomia";
const MARCO = `${PRUEBA}-marco`;
const ASIGNACION = `${PRUEBA}-asignacion`;
const CLASE = "contrato_por_vencer:enviar_a_firma";

async function limpiar() {
  await db.aviso.deleteMany({ where: { OR: [{ contratoMarcoId: MARCO }, { clave: { startsWith: `a-firma:${PRUEBA}` } }] } });
  await db.bitacora.deleteMany({ where: { contratoMarcoId: MARCO } });
  await db.permisoDelAgente.deleteMany({ where: { contratoMarcoId: MARCO } });
  await db.pasoCaso.deleteMany({ where: { casoId: { startsWith: PRUEBA } } });
  await db.correccion.deleteMany({ where: { casoId: { startsWith: PRUEBA } } });
  await db.caso.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.propuesta.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.firmaElectronica.deleteMany({ where: { documentoId: { startsWith: PRUEBA } } });
  await db.documento.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.evento.deleteMany({ where: { id: { startsWith: PRUEBA } } });
  await db.asignacion.deleteMany({ where: { id: ASIGNACION } });
  await db.contratoMarco.deleteMany({ where: { id: MARCO } });
}

async function caso(sufijo: string, texto = "Anexo de prórroga inventado.") {
  const id = `${PRUEBA}-${sufijo}`;
  const referencia = { obraId: "torre-b", contratoMarcoId: MARCO, asignacionId: ASIGNACION };
  await db.documento.create({ data: { ...referencia, id, tipo: "anexo", origen: "redactado", nombre: "Anexo de prórroga", texto } });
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

const falla = (esperada: string) => (error: unknown) => error instanceof RechazoDePermiso && error.falla === esperada;

before(async () => {
  await limpiar();
  const trabajador = await db.asignacion.findFirstOrThrow({ where: { contratoMarcoId: "marco-pintura" }, select: { trabajadorId: true } });
  await db.contratoMarco.create({ data: { id: MARCO, obraId: "torre-b", contratistaId: "soto" } });
  await db.asignacion.create({ data: { id: ASIGNACION, contratoMarcoId: MARCO, trabajadorId: trabajador.trabajadorId } });
});
after(async () => {
  await limpiar();
  await db.$disconnect();
});

test("el permiso se gana con aprobaciones seguidas, lo da quien decide y lo puede quitar cualquiera", async () => {
  const oferta = async () => (await ofertasPara(soto)).find((o) => o.contratoMarcoId === MARCO);
  await aprobarPropuesta(soto, "Luis Soto", await caso("a1"));
  await rechazarPropuesta(soto, "Luis Soto", await caso("r1"), "No corresponde todavía, esperemos.");
  await aprobarPropuesta(soto, "Luis Soto", await caso("a2"));
  await aprobarPropuesta(soto, "Luis Soto", await caso("a3"));
  // El rechazo cortó la racha: van dos.
  assert.equal(await oferta(), undefined);
  await assert.rejects(darPermiso(soto, "Luis Soto", MARCO, CLASE), falla("sin_racha"));

  await aprobarPropuesta(soto, "Luis Soto", await caso("a4"));
  const ofrecida = await oferta();
  assert.equal(ofrecida?.seguidas, 3);
  assert.match(ofrecida!.pregunta, /^Me aprobaste tres prórrogas de contrato seguidas sin cambiar nada/);

  // Lo prohibido no se da nunca, ni lo da quien no decide, ni otro contratista.
  await assert.rejects(darPermiso(soto, "Luis Soto", MARCO, "desvinculacion:enviar_a_firma"), falla("no_se_permite"));
  await assert.rejects(darPermiso(soto, "Luis Soto", MARCO, "termino_de_contrato:enviar_a_firma"), falla("no_se_permite"));
  await assert.rejects(darPermiso(soto, "Luis Soto", MARCO, "retencion:proponer"), falla("no_se_permite"));
  await assert.rejects(darPermiso(administrador, "Ana", MARCO, CLASE), falla("no_te_toca"));
  await assert.rejects(darPermiso(maipo, "Andrés", MARCO, CLASE), falla("no_existe"));

  await darPermiso(soto, "Luis Soto", MARCO, CLASE);
  assert.ok(await permisoVigente(MARCO, CLASE));
  assert.equal(await oferta(), undefined);
  await assert.rejects(darPermiso(soto, "Luis Soto", MARCO, CLASE), falla("ya_existe"));
  assert.equal((await permisosVigentes(administrador)).filter((p) => p.contratista === "Pinturas Soto Limitada" && p.aprobacionesSeguidas === 3).length >= 1, true);
  assert.equal((await permisosVigentes(maipo)).some((p) => p.obra && p.aprobacionesSeguidas === 3 && p.contratista === "Pinturas Soto Limitada"), false);

  const permiso = (await db.permisoDelAgente.findFirstOrThrow({ where: { contratoMarcoId: MARCO, estado: "concedido" } })).id;
  await assert.rejects(quitarPermiso(maipo, permiso), falla("no_existe"));
  await quitarPermiso(administrador, permiso);
  assert.equal(await permisoVigente(MARCO, CLASE), null);
  // Después de quitarlo se cuenta de nuevo desde cero.
  assert.equal(await oferta(), undefined);
});

test("con permiso, el agente envía solo, lo deja en el caso, la bitácora y un aviso; sin espacios por llenar", async () => {
  await db.permisoDelAgente.create({
    data: { obraId: "torre-b", contratoMarcoId: MARCO, clase: CLASE, estado: "concedido", aprobacionesSeguidas: 4, decididoPorId: "contratista" },
  });
  const evento = { id: `${PRUEBA}-evento`, tipo: "parte_de_la_manana", obraId: "torre-b", porCuentaDe: { rol: "mandante", empresaId: "andes" }, fecha: "2026-12-19" } as Evento;
  await db.evento.create({
    data: { id: evento.id, tipo: evento.tipo, obraId: "torre-b", porCuentaDeRol: "mandante", porCuentaDeEmpresaId: "andes", datos: {} },
  });
  const contexto = await abrirContexto(evento, MARCO);
  const propuesta = { accion: "enviar_a_firma" as const, resumen: "Enviar", decide: "contratista" as const, documentoId: "" };

  const conEspacios = await caso("espacios", "Anexo con fecha ___ por llenar.");
  const dejado = await actuarPorPermiso(contexto, conEspacios, { ...propuesta, documentoId: conEspacios });
  assert.equal(dejado?.hecho, false);
  assert.equal((await db.caso.findUniqueOrThrow({ where: { id: conEspacios } })).estado, "esperando_aprobacion");

  const id = await caso("solo");
  const hecho = await actuarPorPermiso(contexto, id, { ...propuesta, documentoId: id });
  assert.equal(hecho?.hecho, true);
  const cerrado = await db.caso.findUniqueOrThrow({ where: { id }, include: { pasos: true, decision: true } });
  assert.equal(cerrado.estado, "cerrado");
  assert.equal(cerrado.decision?.estado, "aprobada");
  assert.match(cerrado.pasos.map((p) => p.texto).join(" "), /Lo envié solo por el permiso del \d+ de \w+ de \d{4}\./);
  assert.ok((await db.documento.findUniqueOrThrow({ where: { id } })).enviadoAFirmaEn);
  assert.equal(await db.bitacora.count({ where: { contratoMarcoId: MARCO, accion: "actuar_por_permiso", actor: "agente" } }), 1);
  assert.equal(await db.aviso.count({ where: { clave: `permiso:${id}`, paraEmpresaId: "soto" } }), 1);

  // Un reintento no repite nada.
  assert.equal(await actuarPorPermiso(contexto, id, { ...propuesta, documentoId: id }), null);

  // Una clase prohibida no se ejecuta aunque alguien hubiera guardado un permiso a mano.
  await db.permisoDelAgente.create({
    data: { obraId: "torre-b", contratoMarcoId: MARCO, clase: "termino_de_contrato:enviar_a_firma", estado: "concedido", aprobacionesSeguidas: 9, decididoPorId: "contratista" },
  });
  const carta = await caso("carta");
  await db.caso.update({ where: { id: carta }, data: { tipo: "termino_de_contrato" } });
  assert.equal(await actuarPorPermiso(contexto, carta, { ...propuesta, documentoId: carta }), null);
  assert.equal((await db.caso.findUniqueOrThrow({ where: { id: carta } })).estado, "esperando_aprobacion");
});

test("decir que no reinicia la cuenta", async () => {
  await db.permisoDelAgente.updateMany({ where: { contratoMarcoId: MARCO }, data: { estado: "retirado", retiradoEn: new Date() } });
  for (const n of [1, 2, 3]) await aprobarPropuesta(soto, "Luis Soto", await caso(`d${n}`));
  assert.ok((await ofertasPara(soto)).some((o) => o.contratoMarcoId === MARCO));
  await declinarPermiso(soto, MARCO, CLASE);
  assert.equal((await ofertasPara(soto)).some((o) => o.contratoMarcoId === MARCO), false);
});
