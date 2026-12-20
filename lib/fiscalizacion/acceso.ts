import path from "node:path";
import { cookies } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { expedienteDeObra } from "@/lib/expediente";
import { alcance, type Quien } from "@/lib/permisos";
import { formatearRut } from "@/lib/reglas";
import { codigoDeFiscalizacion, firmarPase, mismaClave, verificarPase } from "@/lib/sesion/firma";
import type { Prisma } from "@/prisma/generated/client";

// El acceso de un fiscalizador de la Dirección del Trabajo a los documentos de un contratista
// en una obra. Entra con el código de la obra, que está impreso en la obra, y el RUT del
// contratista: el RUT solo no basta, porque es público. No pide permiso a nadie; cada ingreso
// se avisa a las dos partes y todo lo que ve o descarga queda en la bitácora. Solo lectura.
//
// El criterio (se cita el Dictamen 0789/15 de la Dirección del Trabajo) está por confirmar con
// el abogado: hasta entonces las pantallas lo presentan como criterio del equipo.

const COOKIE = "fiscalizacion";
const HORAS = 2;
const RENOVAR = "renovar_codigo_de_fiscalizacion";
export const ACCIONES_DE_FISCALIZACION = ["ingreso_de_fiscalizacion", "consulta_de_fiscalizacion", "descarga_de_fiscalizacion"] as const;
const FRENO = "freno_de_fiscalizacion";
type Accion = (typeof ACCIONES_DE_FISCALIZACION)[number];

const Pase = z.object({ obraId: z.string(), contratoMarcoId: z.string(), codigo: z.string(), vence: z.number() });
export type Pase = z.infer<typeof Pase>;

const sinSeparadores = (texto: string) => texto.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** El código vigente de una obra: cambia cada vez que la administración lo renueva. */
export async function codigoDeObra(obra: { id: string; creadaEn: Date }): Promise<string> {
  const renovado = await db.bitacora.findFirst({
    where: { obraId: obra.id, accion: RENOVAR },
    orderBy: { creadaEn: "desc" },
    select: { creadaEn: true },
  });
  return codigoDeFiscalizacion(obra.id, renovado?.creadaEn ?? obra.creadaEn);
}

/** El administrador de obra cambia el código: el anterior deja de servir y los pases abiertos se cierran. */
export async function renovarCodigo(quien: Extract<Quien, { tipo: "usuario" }>, obraId: string): Promise<boolean> {
  if (quien.rol !== "administrador_obra") return false;
  const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] }, select: { id: true } });
  if (!obra) return false;
  await db.bitacora.create({ data: { obraId, actor: "persona", usuarioId: quien.usuarioId, accion: RENOVAR } });
  return true;
}

/**
 * Busca la obra de ese código y, en ella, al contratista de ese RUT. Sin las dos cosas no hay
 * pase, y la respuesta no dice cuál de las dos falló.
 */
export async function pedirPase(codigo: string, rut: string): Promise<Pase | null> {
  const escrito = sinSeparadores(codigo);
  const rutDelContratista = formatearRut(rut);
  if (escrito.length !== 12 || !rutDelContratista) return null;
  for (const obra of await db.obra.findMany({ select: { id: true, creadaEn: true } })) {
    const vigente = await codigoDeObra(obra);
    if (!mismaClave(sinSeparadores(vigente), escrito)) continue;
    const marco = await db.contratoMarco.findFirst({
      where: { obraId: obra.id, contratista: { rut: rutDelContratista } },
      select: { id: true },
    });
    return marco ? { obraId: obra.id, contratoMarcoId: marco.id, codigo: vigente, vence: Date.now() + HORAS * 60 * 60 * 1000 } : null;
  }
  return null;
}

export async function guardarPase(pase: Pase) {
  (await cookies()).set(COOKIE, firmarPase(pase), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/fiscalizacion",
    maxAge: HORAS * 60 * 60,
  });
}

export async function cerrarPase() {
  (await cookies()).delete({ name: COOKIE, path: "/fiscalizacion" });
}

/** El pase de quien mira, si sigue vigente: no venció y el código no se renovó después. */
export async function paseActual(): Promise<Pase | null> {
  const valor = (await cookies()).get(COOKIE)?.value;
  const pase = Pase.safeParse(valor ? verificarPase(valor) : null).data;
  if (!pase || pase.vence < Date.now()) return null;
  const obra = await db.obra.findUnique({ where: { id: pase.obraId }, select: { id: true, creadaEn: true } });
  return obra && (await codigoDeObra(obra)) === pase.codigo ? pase : null;
}

/** Deja en la bitácora lo que hizo el fiscalizador. No tiene cuenta: queda sin usuario. */
export function registrar(pase: Pase, accion: Accion, detalle: Prisma.InputJsonObject = {}) {
  return db.bitacora.create({
    data: { obraId: pase.obraId, contratoMarcoId: pase.contratoMarcoId, actor: "persona", accion, entrada: { fiscalizacion: true, ...detalle } },
  });
}

const hora = new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Santiago" });

/** Registra el ingreso y se lo avisa a la constructora y al contratista. Es un aviso, no un permiso. */
export async function registrarIngreso(pase: Pase) {
  const marco = await db.contratoMarco.findUniqueOrThrow({
    where: { id: pase.contratoMarcoId },
    include: { obra: true, contratista: true },
  });
  const ingreso = await registrar(pase, "ingreso_de_fiscalizacion", { rutDelContratista: marco.contratista.rut });
  const asunto = `Ingreso de fiscalización DT a las ${hora.format(ingreso.creadaEn)}`;
  const texto = `Alguien entró con el código de fiscalización de ${marco.obra.nombre} y el RUT de ${marco.contratista.razonSocial}, y puede ver y descargar los documentos de sus trabajadores en esa obra. Es un aviso, no un permiso: la plataforma no le pide autorización a nadie. Queda registrado lo que vea y lo que descargue.`;
  const comun = { tipo: "aviso" as const, obraId: marco.obraId, contratoMarcoId: marco.id, asunto, texto };
  await db.aviso.createMany({
    data: [
      { ...comun, paraEmpresaId: marco.obra.mandanteId, clave: `fiscalizacion:${ingreso.id}:mandante` },
      { ...comun, paraEmpresaId: marco.contratistaId, clave: `fiscalizacion:${ingreso.id}:contratista` },
    ],
  });
}

// El fiscalizador ve lo que la constructora puede ver de ese contratista en esa obra, ni más.
async function alcanceDelPase(pase: Pase) {
  const obra = await db.obra.findUniqueOrThrow({ where: { id: pase.obraId }, select: { mandanteId: true } });
  return alcance({ tipo: "parte", rol: "mandante", empresaId: obra.mandanteId, obraId: pase.obraId });
}

/** El filtro de los documentos que entran en el pase: los de ese contratista y los de su gente. */
async function documentosDelPase(pase: Pase): Promise<Prisma.DocumentoWhereInput> {
  const ver = await alcanceDelPase(pase);
  return {
    AND: [
      ver.documentos,
      { obraId: pase.obraId, OR: [{ asignacion: { contratoMarcoId: pase.contratoMarcoId } }, { contratoMarcoId: pase.contratoMarcoId, asignacionId: null }] },
    ],
  };
}

const conArchivo = { OR: [{ ruta: { not: null } }, { texto: { not: null } }] } satisfies Prisma.DocumentoWhereInput;

/** El nombre con que se entrega un documento: el suyo, con la extensión del archivo guardado. */
export function nombreDeArchivo({ nombre, ruta }: { nombre: string; ruta: string | null }): string {
  const extension = ruta ? path.extname(ruta).toLowerCase() : ".txt";
  return nombre.toLowerCase().endsWith(extension) ? nombre : `${nombre}${extension}`;
}

/** Un documento del pase, para entregarlo. null si no entra en él. */
export async function documentoDelPase(pase: Pase, documentoId: string) {
  return db.documento.findFirst({ where: { AND: [{ id: documentoId }, await documentosDelPase(pase)] } });
}

/** Todos los documentos del pase que tienen algo que entregar, para la descarga completa. */
export async function archivosDelPase(pase: Pase) {
  return db.documento.findMany({
    where: { AND: [await documentosDelPase(pase), conArchivo] },
    orderBy: { creadoEn: "asc" },
    include: { asignacion: { select: { trabajador: { select: { nombre: true } } } } },
  });
}

/**
 * La carpeta que ve el fiscalizador: cada trabajador del contratista con los documentos que se
 * le piden y cómo está cada uno, todo lo demás que tiene cargado, sus días registrados, y los
 * documentos del contratista (planillas y certificados). Sin límite de fecha.
 */
export async function carpetaDelPase(pase: Pase) {
  const ver = await alcanceDelPase(pase);
  const [expediente, marco, documentos, dias, asignaciones, ingresos] = await Promise.all([
    expedienteDeObra(ver, pase.obraId),
    db.contratoMarco.findUniqueOrThrow({ where: { id: pase.contratoMarcoId }, include: { obra: true, contratista: true } }),
    db.documento.findMany({
      where: await documentosDelPase(pase),
      orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
      select: {
        id: true,
        tipo: true,
        nombre: true,
        origen: true,
        fecha: true,
        creadoEn: true,
        leidoEn: true,
        asignacionId: true,
        ruta: true,
        texto: true,
        subidoPor: { select: { nombre: true, empresa: { select: { razonSocial: true } } } },
        firmas: { where: ver.firmas, orderBy: { firmadaEn: "asc" }, select: { firmante: true, firmadaEn: true, simulada: true } },
      },
    }),
    db.registroDia.groupBy({
      by: ["asignacionId"],
      where: { AND: [ver.registrosDia, { asignacion: { contratoMarcoId: pase.contratoMarcoId }, enAsistencia: true }] },
      _count: true,
      _min: { fecha: true },
      _max: { fecha: true },
    }),
    db.asignacion.findMany({
      where: { AND: [ver.asignaciones, { contratoMarcoId: pase.contratoMarcoId }] },
      select: { id: true, veredicto: true, veredictoEn: true, ingreso: true, ingresoDecididoEn: true },
    }),
    // Quién aprobó o rechazó cada ingreso: lo decide siempre una persona de la constructora.
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { contratoMarcoId: pase.contratoMarcoId, tipo: "ingreso", decididaEn: { not: null } }] },
      orderBy: { decididaEn: "desc" },
      select: { asignacionId: true, estado: true, decididaEn: true, decididaPor: { select: { nombre: true } } },
    }),
  ]);
  const grupo = expediente?.grupos.find((g) => g.contratoMarcoId === pase.contratoMarcoId);
  const listo = (d: (typeof documentos)[number]) => ({
    id: d.id,
    tipo: d.tipo,
    nombre: d.nombre,
    borrador: d.origen === "redactado",
    fecha: d.fecha,
    subidoEn: d.creadoEn,
    subidoPor: d.subidoPor ? `${d.subidoPor.nombre}, ${d.subidoPor.empresa.razonSocial}` : null,
    leidoEn: d.leidoEn,
    firmas: d.firmas,
    descargable: d.ruta != null || d.texto != null,
  });
  return {
    obra: marco.obra.nombre,
    contratista: { razonSocial: marco.contratista.razonSocial, rut: marco.contratista.rut },
    faena: marco.faena,
    // El representante legal y la mutual no se guardan todavía: la ficha lo dice.
    ficha: { representante: null as string | null, mutual: null as string | null, inicio: marco.fechaInicio, termino: marco.fechaTermino },
    columnas: expediente?.columnas ?? [],
    personas: (grupo?.filas ?? []).map((fila) => {
      const asistencia = dias.find((d) => d.asignacionId === fila.asignacionId);
      const asignacion = asignaciones.find((a) => a.id === fila.asignacionId);
      const decision = ingresos.find((p) => p.asignacionId === fila.asignacionId);
      return {
        revision: {
          veredicto: asignacion?.veredicto ?? null,
          veredictoEn: asignacion?.veredictoEn ?? null,
          ingreso: asignacion?.ingreso ?? "pendiente",
          ingresoDecididoEn: decision?.decididaEn ?? asignacion?.ingresoDecididoEn ?? null,
          ingresoDecididoPor: decision?.decididaPor?.nombre ?? null,
        },
        asignacionId: fila.asignacionId,
        trabajador: fila.trabajador,
        funcion: fila.funcion,
        celdas: fila.celdas,
        documentos: documentos.filter((d) => d.asignacionId === fila.asignacionId).map(listo),
        asistencia: asistencia ? { dias: asistencia._count, desde: asistencia._min.fecha, hasta: asistencia._max.fecha } : null,
      };
    }),
    delContratista: documentos.filter((d) => d.asignacionId === null).map(listo),
  };
}
export type CarpetaDelPase = Awaited<ReturnType<typeof carpetaDelPase>>;

/**
 * Deja en la bitácora de cada obra que el ingreso de fiscalización se frenó por demasiados
 * intentos fallidos. Va a todas porque quien prueba códigos no dice a qué obra apunta. No se
 * guarda la dirección de quien lo intentó.
 */
export async function registrarFreno(intentos: number) {
  const obras = await db.obra.findMany({ select: { id: true } });
  await db.bitacora.createMany({
    data: obras.map(({ id }) => ({ obraId: id, actor: "persona" as const, accion: FRENO, entrada: { fiscalizacion: true, intentos } })),
  });
}

/** Los últimos movimientos de fiscalización de una obra, para que la administración los vea. */
export function movimientosDeFiscalizacion(obraId: string) {
  return db.bitacora.findMany({
    where: { obraId, accion: { in: [...ACCIONES_DE_FISCALIZACION, RENOVAR, FRENO] } },
    orderBy: { creadaEn: "desc" },
    take: 20,
    include: { contratoMarco: { select: { contratista: { select: { razonSocial: true } } } }, usuario: { select: { nombre: true } } },
  });
}

export const CRITERIO = "Criterio por confirmar con el abogado (Dictamen 0789/15).";
const NO_CARGADO = "No cargado";
const fechaDeFicha = new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/** La ficha del contratista en la obra. Lo que la plataforma no tiene dice «No cargado». */
export function fichaDe(carpeta: CarpetaDelPase) {
  const [numero, verificador] = carpeta.contratista.rut.split("-");
  return {
    obra: carpeta.obra,
    filas: [
      { rotulo: "Razón social", valor: carpeta.contratista.razonSocial },
      { rotulo: "RUT", valor: `${Number(numero).toLocaleString("es-CL")}-${verificador}` },
      { rotulo: "Representante legal", valor: carpeta.ficha.representante ?? NO_CARGADO },
      { rotulo: "Mutual", valor: carpeta.ficha.mutual ?? NO_CARGADO },
      { rotulo: "Faena", valor: carpeta.faena ?? NO_CARGADO },
      { rotulo: "Inicio en la obra", valor: carpeta.ficha.inicio ? fechaDeFicha.format(carpeta.ficha.inicio) : NO_CARGADO },
      { rotulo: "Término en la obra", valor: carpeta.ficha.termino ? fechaDeFicha.format(carpeta.ficha.termino) : NO_CARGADO },
      { rotulo: "Trabajadores en la obra", valor: String(carpeta.personas.length) },
    ],
    nota: `Solo lectura. Lo registrado en la plataforma al momento de la consulta, con datos inventados para la demostración. ${CRITERIO}`,
  };
}
