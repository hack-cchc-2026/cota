import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { TIPOS_DE_CONSENTIMIENTO, VERSION_DE_TEXTOS } from "./textos";

export * from "./fallas";
export * from "./textos";

const DIAS_A_LA_VISTA = 45;

/**
 * La carpeta de un trabajador, para su teléfono: qué aceptó, qué datos faltan, qué tiene por
 * firmar, sus documentos y los días que le registraron. `ver` es su propio alcance, así que
 * aquí nunca aparece nada de otra persona.
 */
export async function carpetaDelTrabajador(ver: Alcance) {
  const desde = new Date(Date.now() - DIAS_A_LA_VISTA * 24 * 60 * 60 * 1000);
  const [trabajador, asignaciones, consentimientos, documentos, registros, avisos] = await Promise.all([
    db.trabajador.findFirst({ where: ver.trabajadores, include: { contratista: true } }),
    db.asignacion.findMany({
      where: ver.asignaciones,
      orderBy: { creadaEn: "asc" },
      include: { contratoMarco: { include: { obra: true } }, solicitud: true },
    }),
    db.consentimiento.findMany({ where: ver.consentimientos, orderBy: { aceptadoEn: "desc" } }),
    db.documento.findMany({
      where: ver.documentos,
      orderBy: { creadoEn: "asc" },
      include: { firmas: true },
    }),
    db.registroDia.findMany({
      where: { AND: [ver.registrosDia, { fecha: { gte: desde }, OR: [{ enFicha: true }, { enAsistencia: true }] }] },
      orderBy: { fecha: "desc" },
      include: { obra: true },
    }),
    db.aviso.findMany({
      where: { AND: [ver.avisos, { leidoEn: null }] },
      orderBy: { creadoEn: "desc" },
      take: 5,
      select: { id: true, asunto: true, texto: true, creadoEn: true },
    }),
  ]);
  if (!trabajador) return null;

  const aceptado = Object.fromEntries(
    TIPOS_DE_CONSENTIMIENTO.map((tipo) => [
      tipo,
      consentimientos.find((c) => c.tipo === tipo && c.versionTexto === VERSION_DE_TEXTOS)?.aceptadoEn ?? null,
    ]),
  ) as Record<(typeof TIPOS_DE_CONSENTIMIENTO)[number], Date | null>;

  const papeles = documentos.map((documento) => {
    const suya = documento.firmas.find((f) => f.firmante === "trabajador") ?? null;
    return {
      documentoId: documento.id,
      nombre: documento.nombre,
      tipo: documento.tipo,
      // Solo lo que una persona de su empleador aprobó enviarle.
      esperaSuFirma: documento.enviadoAFirmaEn != null && suya == null,
      enviadoAFirmaEn: documento.enviadoAFirmaEn,
      firmadoEn: suya?.firmadaEn ?? null,
      firmaSimulada: suya?.simulada ?? false,
      copiaEnviadaA: suya?.copiaEnviadaA ?? null,
      firmoElEmpleador: documento.firmas.some((f) => f.firmante === "empleador"),
    };
  });

  const dias = registros.map((r) => ({
    registroId: r.id,
    fecha: r.fecha.toISOString().slice(0, 10),
    obra: r.obra.nombre,
    // Lo que dice cada lado, sin decir quién tiene la razón.
    declaradoPorEmpleador: r.enFicha,
    marcoAsistencia: r.enAsistencia,
    entrada: r.horaEntrada,
    salida: r.horaSalida,
    confirmacion: r.confirmacion,
    comentario: r.comentarioTrabajador,
    respondidoEn: r.respondidoEn,
    respuestaDeLaConstructora: r.respuestaReclamo,
  }));

  const solicitud = asignaciones.find((a) => a.solicitud)?.solicitud ?? null;
  // Previsión, salud y banco se piden recién al contratar: con la solicitud aceptada, o cuando
  // el empleador cargó el contrato él mismo y nunca hubo solicitud.
  const contratado = solicitud ? solicitud.estado === "aceptada" : asignaciones.length > 0;
  const contratacion = await db.datosContratacion.findFirst({ where: { AND: [{ trabajadorId: trabajador.id }, ver.datosContratacion] } });
  const faltanDatos = !trabajador.rut || (!trabajador.telefono && !trabajador.email);
  return {
    trabajador: {
      id: trabajador.id,
      nombre: trabajador.nombre,
      rut: trabajador.rut,
      telefono: trabajador.telefono,
      email: trabajador.email,
    },
    empleador: trabajador.contratista.razonSocial,
    obras: [...new Set(asignaciones.map((a) => a.contratoMarco.obra.nombre))],
    /** Si ya puede entrar a cada obra. El motivo de un rechazo es para su empleador y no va aquí. */
    ingresos: asignaciones.map((a) => ({ obra: a.contratoMarco.obra.nombre, estado: a.ingreso })),
    solicitud: solicitud && {
      estado: solicitud.estado,
      modalidadFirma: solicitud.modalidadFirma,
      motivoRechazo: solicitud.motivoRechazo,
    },
    contratado,
    contratacion: contratacion && {
      afp: contratacion.afp,
      salud: contratacion.salud,
      banco: contratacion.banco,
      tipoCuenta: contratacion.tipoCuenta,
      numeroCuenta: contratacion.numeroCuenta,
    },
    aceptado,
    /** Lo último que le avisaron: que tiene algo por firmar, qué pasó con su solicitud. */
    avisos,
    faltanDatos,
    papeles,
    porFirmar: papeles.filter((p) => p.esperaSuFirma),
    dias,
    diasPorResponder: dias.filter((d) => d.confirmacion === "pendiente"),
    // En orden: primero lo que destraba lo demás.
    pendientes: [
      ...(aceptado.privacidad ? [] : ["privacidad" as const]),
      ...(faltanDatos ? ["datos" as const] : []),
      ...(contratado && solicitud && !contratacion ? ["contratacion" as const] : []),
      ...(papeles.some((p) => p.esperaSuFirma) ? ["firmar" as const] : []),
      ...(dias.some((d) => d.confirmacion === "pendiente") ? ["dias" as const] : []),
    ],
  };
}
export type CarpetaDelTrabajador = NonNullable<Awaited<ReturnType<typeof carpetaDelTrabajador>>>;
