import "dotenv/config";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { borrar } from "@/lib/almacen";
import { db } from "@/lib/db";
import { alcance, type Quien } from "@/lib/permisos";
import { carpetasDe, recibirCarpeta } from "./index";
import { aceptarTrabajadorNuevo, confirmarCarpeta, moverArchivo, RechazoDeCarpeta } from "./ordenar";

// Necesita la base con los datos inventados (`pnpm db:seed`) y el proceso de fondo detenido:
// deja eventos en la cola y los borra al terminar.
type Usuario = Extract<Quien, { tipo: "usuario" }>;
const soto: Usuario = { tipo: "usuario", usuarioId: "contratista", rol: "contratista", empresaId: "soto" };
const maipo: Usuario = { tipo: "usuario", usuarioId: "contratista-maipo", rol: "contratista", empresaId: "maipo" };
const administrativo: Usuario = { tipo: "usuario", usuarioId: "administrativo", rol: "administrativo_obra", empresaId: "andes" };
const RUT_NUEVO = "20156793-9";
const ENVIO = "00000000-0000-4000-8000-00000000c0de";

async function limpiar() {
  const carpetas = await db.carpeta.findMany({ where: { subidaPorId: "contratista", documentos: { some: { nombre: { startsWith: "prueba-carpeta" } } } } });
  const ids = carpetas.map(({ id }) => id);
  const documentos = await db.documento.findMany({ where: { carpetaId: { in: ids } } });
  const nuevos = await db.asignacion.findMany({ where: { trabajador: { rut: RUT_NUEVO } } });
  const asignaciones = nuevos.map(({ id }) => id);
  await db.bitacora.deleteMany({
    where: { OR: [{ asignacionId: { in: asignaciones } }, ...ids.map((id) => ({ entrada: { path: ["carpetaId"], equals: id } }))] },
  });
  await db.correccion.deleteMany({ where: { regla: "carpeta", motivo: { contains: "prueba-carpeta" } } });
  await db.evento.deleteMany({ where: { OR: [{ clave: `envio:${ENVIO}` }, { tipo: "documentos_recibidos", estado: "pendiente", datos: { path: ["contratoMarcoId"], equals: "marco-pintura" } }] } });
  await db.documento.deleteMany({ where: { carpetaId: { in: ids } } });
  await db.carpeta.deleteMany({ where: { id: { in: ids } } });
  await db.asignacion.deleteMany({ where: { id: { in: asignaciones } } });
  await db.trabajador.deleteMany({ where: { rut: RUT_NUEVO } });
  await Promise.all(documentos.map(({ ruta }) => (ruta ? borrar(ruta).catch(() => undefined) : undefined)));
}

function formulario(nombres: string[]) {
  const datos = new FormData();
  datos.set("envio", ENVIO);
  for (const nombre of nombres) datos.append("archivos", new File([`Archivo inventado ${nombre}`], nombre, { type: "text/plain" }));
  return datos;
}

const falla = (esperada: string) => (error: unknown) => error instanceof RechazoDeCarpeta && error.falla === esperada;

before(limpiar);
after(async () => {
  await limpiar();
  await db.$disconnect();
});

test("una carpeta se guarda sin trabajador, deja un solo evento y después se ordena y confirma", async () => {
  const nombres = ["prueba-carpeta-1.txt", "prueba-carpeta-2.txt", "prueba-carpeta-3.txt"];
  const carpetaId = await recibirCarpeta(soto, "marco-pintura", formulario(nombres));
  assert.ok(carpetaId);
  // El mismo envío, dos veces: no entra de nuevo.
  assert.equal(await recibirCarpeta(soto, "marco-pintura", formulario(nombres)), null);
  assert.equal(await db.evento.count({ where: { tipo: "carpeta_recibida", clave: `envio:${ENVIO}` } }), 1);

  const [carpeta] = await carpetasDe(soto, { id: carpetaId });
  assert.equal(carpeta?.estado, "recibida");
  assert.deepEqual(carpeta?.documentos.map((d) => [d.nombre, d.tipo, d.asignacionId]), nombres.map((n) => [n, "otro", null]));
  assert.equal((await carpetasDe(maipo, { id: carpetaId })).length, 0);
  assert.equal((await carpetasDe(administrativo, { id: carpetaId })).length, 0);
  // La constructora no ve los archivos sueltos de la carpeta.
  assert.equal(await db.documento.count({ where: { AND: [{ carpetaId }, alcance(administrativo).documentos] } }), 0);

  await assert.rejects(confirmarCarpeta(soto, carpetaId), falla("sin_ordenar"));

  // Lo que deja el agente: el primero es de Carlos, el segundo de alguien que no está, el tercero de nadie.
  const [uno, dos, tres] = carpeta!.documentos;
  await db.documento.update({
    where: { id: uno!.id },
    data: { asignacionId: "asignacion-01", tipo: "papel_legajo", papel: "reglamento_interno", clasificacion: { tipo: "papel_legajo", papel: "reglamento_interno", asignacionId: "asignacion-01", trabajadorNuevo: null, motivo: "Prueba" } },
  });
  await db.documento.update({
    where: { id: dos!.id },
    data: { clasificacion: { tipo: "contrato_trabajo", papel: null, asignacionId: null, trabajadorNuevo: { nombre: "Persona de Prueba Inventada", rut: "20.156.793-9" }, motivo: "Prueba" } },
  });
  await db.carpeta.update({ where: { id: carpetaId }, data: { estado: "ordenada", ordenadaEn: new Date() } });

  await assert.rejects(moverArchivo(soto, uno!.id, "asignacion-01", "Es de Carlos, de eso no hay duda."), falla("mismo_lugar"));
  await assert.rejects(moverArchivo(soto, uno!.id, null, "no"), falla("falta_motivo"));
  await assert.rejects(moverArchivo(maipo, uno!.id, null, "No es de nadie de esta obra."), falla("no_existe"));
  await assert.rejects(moverArchivo(soto, tres!.id, "asignacion-maipo-1", "Es de un enfierrador de la obra."), falla("no_existe"));
  await moverArchivo(soto, uno!.id, "asignacion-02", "El comprobante trae el nombre de Jorge, no el de Carlos.");
  const movido = await db.documento.findUniqueOrThrow({ where: { id: uno!.id } });
  assert.deepEqual([movido.asignacionId, movido.tipo, movido.papel], ["asignacion-02", "papel_legajo", "reglamento_interno"]);
  assert.equal(await db.correccion.count({ where: { regla: "carpeta", asignacionId: "asignacion-02", motivo: { contains: "prueba-carpeta-1.txt" } } }), 1);

  await assert.rejects(aceptarTrabajadorNuevo(soto, carpetaId, "11.111.111-1"), falla("sin_archivos_suyos"));
  await aceptarTrabajadorNuevo(soto, carpetaId, "20.156.793-9");
  const nuevo = await db.trabajador.findFirstOrThrow({ where: { rut: RUT_NUEVO }, include: { asignaciones: { include: { documentos: true } } } });
  assert.equal(nuevo.nombre, "Persona de Prueba Inventada");
  assert.deepEqual(nuevo.asignaciones[0]?.documentos.map((d) => [d.id, d.tipo]), [[dos!.id, "contrato_trabajo"]]);

  await confirmarCarpeta(soto, carpetaId);
  assert.equal((await db.carpeta.findUniqueOrThrow({ where: { id: carpetaId } })).estado, "confirmada");
});
