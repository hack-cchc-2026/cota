import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { esFecha, fechaEnChile, formatearRut, reunirMarco } from "@/lib/reglas";
import { FichaAsistencia, FichaContratoMarco } from "@/lib/tipos";
import type { EstadoIngreso, EstadoVeredicto, Gravedad } from "@/prisma/generated/enums";
import { estadoDelDia, resumirDia, type EstadoDelDia } from "./cruce";
import { abreLaObra } from "./trabajo";

export * from "./cruce";
export * from "./marcas";
export * from "./puerta";
export * from "./fallas";
export * from "./trabajo";

export const comoDia = (fecha: string) => new Date(`${fecha}T00:00:00Z`);

/** Un día que ya llegó: hoy en Chile o antes. */
export const esDiaUsable = (fecha: string) => esFecha(fecha) && fecha <= fechaEnChile();

/** El día que pide la dirección, o hoy en Chile si no pide uno que sirva. */
export const diaPedido = (texto: unknown): string =>
  typeof texto === "string" && esDiaUsable(texto) ? texto : fechaEnChile();

const comoIso = (fecha: Date | null) => fecha?.toISOString().slice(0, 10) ?? null;

/** Si un día cae dentro del plazo de la faena. Un contrato marco sin fechas todavía no limita. */
export function enPlazoDelMarco(marco: { fechaInicio: Date | null; fechaTermino: Date | null }, fecha: string) {
  const [inicio, termino] = [comoIso(marco.fechaInicio), comoIso(marco.fechaTermino)];
  return (!inicio || fecha >= inicio) && (!termino || fecha <= termino);
}

/** Las reglas vigentes de cada contrato marco que se puede ver: el contrato y sus anexos ya leídos. */
async function reglasPorMarco(ver: Alcance) {
  const contratos = await db.documento.findMany({
    where: { AND: [{ tipo: "contrato_marco", asignacionId: null, leidoEn: { not: null } }, ver.documentos] },
    orderBy: { creadoEn: "asc" },
    select: { id: true, contratoMarcoId: true, lectura: true },
  });
  return (contratoMarcoId: string) =>
    reunirMarco(
      contratos.flatMap((d) => {
        const ficha = d.contratoMarcoId === contratoMarcoId ? FichaContratoMarco.safeParse(d.lectura) : null;
        return ficha?.success ? [{ documentoId: d.id, ficha: ficha.data }] : [];
      }),
    )?.ficha ?? null;
}

/**
 * Una hoja ya leída que no sirve para ese día: trae otra fecha o no trae a nadie. Sigue a la
 * vista, como hoja que no se pudo leer, pero no cuenta como asistencia del día.
 */
export function hojaDescartada(lectura: unknown, fecha: string): boolean {
  const leida = FichaAsistencia.safeParse(lectura);
  if (!leida.success) return false;
  return leida.data.filas.length === 0 || (leida.data.fecha !== "" && leida.data.fecha !== fecha);
}
const hojaLeida = (hoja: { lectura: unknown }, fecha: string) => hoja.lectura != null && !hojaDescartada(hoja.lectura, fecha);

export type Observacion = { id: string; regla: string; descripcion: string; gravedad: Gravedad };

export type PersonaDelDia = {
  registroId: string | null;
  asignacionId: string | null;
  nombre: string;
  rut: string | null;
  funcion: string | null;
  veredicto: EstadoVeredicto | null;
  ingreso: EstadoIngreso | null;
  enFicha: boolean;
  faena: string | null;
  enAsistencia: boolean;
  entrada: string | null;
  salida: string | null;
  confirmacion: "pendiente" | "confirmado" | "no_calza" | null;
  comentarioDelTrabajador: string | null;
  /** Lo que la constructora le contestó a su «no calza», si ya lo hizo. */
  respuestaAlReclamo: string | null;
  estado: EstadoDelDia;
  observaciones: Observacion[];
};

type Registro = {
  id: string;
  asignacionId: string | null;
  rut: string;
  nombre: string;
  enFicha: boolean;
  faenaDeclarada: string | null;
  enAsistencia: boolean;
  horaEntrada: string | null;
  horaSalida: string | null;
  confirmacion: "pendiente" | "confirmado" | "no_calza" | null;
  comentarioTrabajador: string | null;
  respuestaReclamo: string | null;
};
type Asignada = {
  id: string;
  funcion: string | null;
  veredicto: EstadoVeredicto | null;
  ingreso: EstadoIngreso;
  trabajador: { nombre: string; rut: string | null };
};
type HallazgoDelDia = Observacion & { registroDiaId: string | null };

const mismoRut = (a: string | null, b: string | null) => {
  const [uno, otro] = [a && formatearRut(a), b && formatearRut(b)];
  return uno != null && uno === otro;
};

function persona(
  asignacion: Asignada | null,
  registro: Registro | null,
  hallazgos: HallazgoDelDia[],
  hay: { hayFicha: boolean; hayAsistencia: boolean },
): PersonaDelDia {
  return {
    registroId: registro?.id ?? null,
    asignacionId: asignacion?.id ?? null,
    nombre: asignacion?.trabajador.nombre ?? registro?.nombre ?? "",
    rut: asignacion?.trabajador.rut ?? registro?.rut ?? null,
    funcion: asignacion?.funcion ?? null,
    veredicto: asignacion?.veredicto ?? null,
    ingreso: asignacion?.ingreso ?? null,
    enFicha: registro?.enFicha ?? false,
    faena: registro?.faenaDeclarada ?? null,
    enAsistencia: registro?.enAsistencia ?? false,
    entrada: registro?.horaEntrada ?? null,
    salida: registro?.horaSalida ?? null,
    // Lo que respondió el trabajador sobre ese día. Solo llega a la constructora.
    confirmacion: registro?.confirmacion ?? null,
    comentarioDelTrabajador: registro?.comentarioTrabajador ?? null,
    respuestaAlReclamo: registro?.respuestaReclamo ?? null,
    estado: estadoDelDia(registro && { ...registro, habilitado: asignacion?.ingreso === "aprobado" }, hay),
    observaciones: registro
      ? hallazgos
          .filter((h) => h.registroDiaId === registro.id)
          .map(({ id, regla, descripcion, gravedad }) => ({ id, regla, descripcion, gravedad }))
      : [],
  };
}

const PENDIENTES = ["pendiente", "en_proceso"];

/** Los eventos de un tipo para ese día, del más nuevo al más viejo. Solo su estado. */
async function eventosDelDia(obraId: string, tipo: string, fecha: string) {
  const eventos = await db.evento.findMany({
    where: { obraId, tipo, datos: { path: ["fecha"], equals: fecha } },
    orderBy: { creadoEn: "desc" },
    select: { estado: true, error: true, datos: true },
  });
  return eventos.map(({ datos, ...evento }) => ({ ...evento, datos: datos as Record<string, unknown> }));
}

const hallazgosDelDia = (ver: Alcance, obraId: string, dia: Date) =>
  db.hallazgo.findMany({
    where: {
      AND: [
        { obraId, cruce: "papel_practica", estado: "abierto" },
        { OR: [{ registroDia: { fecha: dia } }, { registroDiaId: null }] },
        ver.hallazgos,
      ],
    },
    orderBy: { creadoEn: "asc" },
  });

/**
 * La ficha del día de un contrato marco, como la ve su contratista: su gente, a quién declaró,
 * quién marcó en la asistencia y lo que el agente observó.
 */
export async function fichaDelDia(ver: Alcance, fecha: string, contratoMarcoId?: string) {
  const contratos = await db.contratoMarco.findMany({
    where: ver.contratosMarco,
    orderBy: { creadoEn: "asc" },
    include: { obra: true },
  });
  const marco = contratoMarcoId ? contratos.find((c) => c.id === contratoMarcoId) : contratos[0];
  if (!marco) return null;

  const dia = comoDia(fecha);
  const [asignaciones, ficha, marcados, observados, hojas, eventos, reglasDe] = await Promise.all([
    db.asignacion.findMany({
      where: { AND: [{ contratoMarcoId: marco.id }, ver.asignaciones] },
      include: { trabajador: true },
      orderBy: { trabajador: { nombre: "asc" } },
    }),
    db.fichaDiaria.findFirst({
      where: { AND: [{ contratoMarcoId: marco.id, fecha: dia }, ver.fichasDiarias] },
      include: { cerradaPor: true },
    }),
    db.registroDia.findMany({
      where: { AND: [{ obraId: marco.obraId, fecha: dia }, ver.registrosDia] },
      orderBy: { nombre: "asc" },
    }),
    hallazgosDelDia(ver, marco.obraId, dia),
    db.documento.findMany({
      where: { AND: [{ obraId: marco.obraId, tipo: "asistencia", fecha: dia }, ver.documentos] },
    }),
    eventosDelDia(marco.obraId, "ficha_diaria_recibida", fecha),
    reglasPorMarco(ver),
  ]);

  const cerrada = ficha?.cerradaEn != null;
  // Mientras la ficha está abierta no se muestra la asistencia ni lo que el agente observó de
  // ella: el contratista declara lo que sabe, no lo que ya marcó el control de acceso.
  // Lo que el trabajador respondió sobre su día es para la constructora, no para su empleador.
  const sinRespuesta = marcados.map((r) => ({ ...r, confirmacion: null, comentarioTrabajador: null, respuestaReclamo: null }));
  const registros = cerrada
    ? sinRespuesta
    : sinRespuesta.map((r) => ({ ...r, enAsistencia: false, horaEntrada: null, horaSalida: null }));
  const hallazgos = cerrada ? observados : [];
  const propias = cerrada ? hojas.filter((h) => h.contratoMarcoId === marco.id) : [];
  const hay = {
    hayFicha: cerrada,
    hayAsistencia: propias.some((h) => hojaLeida(h, fecha)) || registros.some((r) => r.enAsistencia),
  };

  const usados = new Set<string>();
  const personas = asignaciones.map((asignacion) => {
    const registro =
      registros.find((r) => r.asignacionId === asignacion.id) ??
      registros.find((r) => r.asignacionId == null && mismoRut(r.rut, asignacion.trabajador.rut)) ??
      null;
    if (registro) usados.add(registro.id);
    return persona(asignacion, registro, hallazgos, hay);
  });
  // Gente que aparece en su ficha o en su libro y que no tiene cargada en este contrato marco.
  const sinCargar = registros
    .filter(
      (r) =>
        !usados.has(r.id) &&
        r.asignacionId == null &&
        ((ficha && r.fichaDiariaId === ficha.id) || propias.some((h) => h.id === r.asistenciaDocumentoId)),
    )
    .map((registro) => persona(null, registro, hallazgos, hay));

  return {
    contratos,
    marco,
    fecha,
    esHoy: fecha === fechaEnChile(),
    // Si la obra abre ese día según el contrato marco, y si el día cae dentro de su plazo.
    seTrabaja: abreLaObra(reglasDe(marco.id), fecha),
    enPlazo: enPlazoDelMarco(marco, fecha),
    cerrada,
    cerradaEn: ficha?.cerradaEn ?? null,
    cerradaPor: ficha?.cerradaPor?.nombre ?? null,
    corregidaEn: ficha?.corregidaEn ?? null,
    motivoCorreccion: ficha?.motivoCorreccion ?? null,
    enRevision: eventos.some((e) => ficha && e.datos["fichaDiariaId"] === ficha.id && PENDIENTES.includes(e.estado)),
    personas,
    sinCargar,
    resumen: resumirDia([...personas, ...sinCargar].map((p) => p.estado)),
  };
}
export type FichaDelDia = NonNullable<Awaited<ReturnType<typeof fichaDelDia>>>;

export type EstadoDeHoja = "en_revision" | "leida" | "no_se_pudo";

/**
 * El día de una obra, como lo ve la constructora: las hojas de asistencia que se subieron, qué
 * contratistas cerraron su ficha y, por contratista, quién vino según cada fuente.
 */
export async function asistenciaDelDia(ver: Alcance, fecha: string, obraId?: string) {
  const obras = await db.obra.findMany({ where: ver.obras, orderBy: { nombre: "asc" } });
  const obra = obraId ? obras.find((o) => o.id === obraId) : obras[0];
  if (!obra) return null;

  const dia = comoDia(fecha);
  const [marcos, documentos, fichas, registros, hallazgos, eventos] = await Promise.all([
    db.contratoMarco.findMany({
      where: { AND: [{ obraId: obra.id }, ver.contratosMarco] },
      orderBy: { creadoEn: "asc" },
      include: {
        contratista: true,
        _count: { select: { asignaciones: { where: { ingreso: "aprobado" } } } },
      },
    }),
    db.documento.findMany({
      where: { AND: [{ obraId: obra.id, tipo: "asistencia", fecha: dia }, ver.documentos] },
      orderBy: { creadoEn: "desc" },
      include: { subidoPor: true },
    }),
    db.fichaDiaria.findMany({
      where: { AND: [{ fecha: dia, contratoMarco: { obraId: obra.id } }, ver.fichasDiarias] },
    }),
    db.registroDia.findMany({
      where: { AND: [{ obraId: obra.id, fecha: dia }, ver.registrosDia] },
      orderBy: { nombre: "asc" },
      include: { asignacion: { include: { trabajador: true } } },
    }),
    hallazgosDelDia(ver, obra.id, dia),
    eventosDelDia(obra.id, "asistencia_recibida", fecha),
  ]);

  const hojas = documentos.map((documento) => {
    const evento = eventos.find((e) => e.datos["documentoId"] === documento.id);
    const descartada = hojaDescartada(documento.lectura, fecha);
    const estado: EstadoDeHoja =
      evento?.estado === "fallido" || descartada
        ? "no_se_pudo"
        : documento.lectura != null && !(evento && PENDIENTES.includes(evento.estado))
          ? "leida"
          : "en_revision";
    return {
      documentoId: documento.id,
      nombre: documento.nombre,
      contratoMarcoId: documento.contratoMarcoId,
      subidaEn: documento.creadoEn,
      subidaPor: documento.subidoPor?.nombre ?? null,
      estado,
      error:
        estado === "no_se_pudo"
          ? (evento?.error ?? (descartada ? "La hoja no sirve para este día: trae otra fecha o no trae a nadie." : null))
          : null,
      // Una hoja que no dejó ninguna marca se puede quitar sin cambiar nada del día.
      sePuedeQuitar: !registros.some((r) => r.asistenciaDocumentoId === documento.id),
    };
  });
  const hayAsistencia = documentos.some((d) => hojaLeida(d, fecha)) || registros.some((r) => r.enAsistencia);
  const cerradas = new Map(fichas.filter((f) => f.cerradaEn != null).map((f) => [f.contratoMarcoId, f]));

  const marcoDe = (r: (typeof registros)[number]) =>
    r.asignacion?.contratoMarcoId ??
    fichas.find((f) => f.id === r.fichaDiariaId)?.contratoMarcoId ??
    documentos.find((d) => d.id === r.asistenciaDocumentoId)?.contratoMarcoId ??
    null;
  const armar = (r: (typeof registros)[number], marcoId: string | null) =>
    persona(r.asignacion, r, hallazgos, { hayFicha: marcoId != null && cerradas.has(marcoId), hayAsistencia });

  const contratistas = marcos.map((marco) => {
    const personas = registros.filter((r) => marcoDe(r) === marco.id).map((r) => armar(r, marco.id));
    return {
      contratoMarcoId: marco.id,
      contratista: marco.contratista.razonSocial,
      faena: marco.faena,
      // Con ingreso aprobado: los que pueden estar en la obra ese día.
      habilitados: marco._count.asignaciones,
      fichaCerradaEn: cerradas.get(marco.id)?.cerradaEn ?? null,
      personas,
      resumen: resumirDia(personas.map((p) => p.estado)),
    };
  });
  const sinContratista = registros.filter((r) => marcoDe(r) === null).map((r) => armar(r, null));

  // Lo que el agente observó de una hoja y no de una persona: una fila que no se lee.
  const ids = new Set(documentos.map((d) => d.id));
  const deLasHojas = hallazgos
    .filter(
      (h) =>
        h.registroDiaId == null &&
        Array.isArray(h.evidencias) &&
        h.evidencias.some(
          (e) => e != null && typeof e === "object" && "documentoId" in e && ids.has(String(e["documentoId"])),
        ),
    )
    .map(({ id, regla, descripcion, gravedad }): Observacion => ({ id, regla, descripcion, gravedad }));

  return {
    obras,
    obra,
    fecha,
    conectadaEn: obra.asistenciaConectadaEn,
    hojas,
    contratistas,
    sinContratista,
    deLasHojas,
    resumen: resumirDia([...contratistas.flatMap((c) => c.personas), ...sinContratista].map((p) => p.estado)),
  };
}
export type AsistenciaDelDia = NonNullable<Awaited<ReturnType<typeof asistenciaDelDia>>>;

/**
 * Cómo va un día en cada contrato marco que se puede ver: si el contratista cerró su ficha y
 * si ya se subió alguna hoja de asistencia. Sirve para recordar lo que falta en el inicio.
 * Un contratista sabe de la asistencia por su propio libro o por las marcas de su gente: la
 * hoja de toda la obra no la ve.
 */
export async function estadoDelDiaPorContrato(ver: Alcance, fecha: string = fechaEnChile()) {
  const dia = comoDia(fecha);
  const [marcos, fichas, hojas, marcas, reglasDe] = await Promise.all([
    db.contratoMarco.findMany({
      where: ver.contratosMarco,
      orderBy: { creadoEn: "asc" },
      include: {
        obra: true,
        contratista: true,
        _count: { select: { asignaciones: { where: { ingreso: "aprobado" } } } },
      },
    }),
    db.fichaDiaria.findMany({ where: { AND: [{ fecha: dia, cerradaEn: { not: null } }, ver.fichasDiarias] } }),
    db.documento.findMany({
      where: { AND: [{ tipo: "asistencia", fecha: dia }, ver.documentos] },
      select: { obraId: true, contratoMarcoId: true, lectura: true },
    }),
    db.registroDia.findMany({
      where: { AND: [{ fecha: dia, enAsistencia: true }, ver.registrosDia] },
      select: { asignacion: { select: { contratoMarcoId: true } } },
    }),
    // De ahí salen el horario y las fechas de la faena.
    reglasPorMarco(ver),
  ]);
  return marcos.map((marco) => {
    const habilitados = marco._count.asignaciones;
    const seTrabaja = abreLaObra(reglasDe(marco.id), fecha);
    return {
      contratoMarcoId: marco.id,
      obraId: marco.obraId,
      obra: marco.obra.nombre,
      contratista: marco.contratista.razonSocial,
      fecha,
      habilitados,
      // Si la obra abre ese día para este contrato: no en fin de semana, feriado ni fuera de plazo.
      seTrabaja,
      // Sin nadie con ingreso aprobado, o en un día sin trabajo, no hay ficha ni asistencia que esperar.
      seEspera: seTrabaja && habilitados > 0,
      fichaCerradaEn: fichas.find((f) => f.contratoMarcoId === marco.id)?.cerradaEn ?? null,
      asistenciaSubida:
        hojas.some(
          (h) =>
            h.obraId === marco.obraId &&
            (h.contratoMarcoId == null || h.contratoMarcoId === marco.id) &&
            !hojaDescartada(h.lectura, fecha),
        ) ||
        marcas.some((r) => r.asignacion?.contratoMarcoId === marco.id),
    };
  });
}
export type EstadoDelDiaPorContrato = Awaited<ReturnType<typeof estadoDelDiaPorContrato>>[number];

