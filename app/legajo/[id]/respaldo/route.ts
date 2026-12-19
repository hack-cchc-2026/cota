import { z } from "zod";
import { cargarActividad } from "@/app/_ui/Actividad";
import { NOMBRE_DE_VEREDICTO, rutConPuntos } from "@/app/_ui/formato";
import { descargaDeCsv, enCsv, type LineaDeCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { alcance } from "@/lib/permisos";
import { fechaEnChile, nombreDelMes } from "@/lib/reglas";
import { sesionActual } from "@/lib/sesion";
import { Evidencia } from "@/lib/tipos";

const momento = new Intl.DateTimeFormat("es-CL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});
const cuando = (fecha: Date | null) => (fecha ? momento.format(fecha) : "");
const dia = (fecha: Date | null) => fecha?.toISOString().slice(0, 10) ?? "";
const siNo = (valor: boolean) => (valor ? "Sí" : "No");

const INGRESO = { pendiente: "Sin decidir", aprobado: "Aprobado", rechazado: "Rechazado o retirado" } as const;
const CONFIRMACION = { pendiente: "Sin responder", confirmado: "Confirmó", no_calza: "Dice que no calza" } as const;
const FIRMANTE: Record<string, string> = { trabajador: "trabajador", empleador: "empleador" };

/**
 * El legajo de un trabajador en una planilla: sus documentos, lo que observó el agente con sus
 * citas, lo que decidió cada persona, sus días y sus meses. Es lo mismo que la constructora ya
 * ve en pantalla, junto. Solo la constructora, y queda anotado quién lo bajó.
 */
export async function GET(_pedido: Request, { params }: RouteContext<"/legajo/[id]/respaldo">) {
  const noExiste = new Response("No existe o no lo puedes ver.", { status: 404 });
  const sesion = await sesionActual();
  if (sesion?.quien.tipo !== "usuario" || sesion.quien.rol === "contratista" || sesion.quien.rol === "portero") return noExiste;
  const ver = alcance(sesion.quien);
  const { id } = await params;

  const asignacion = await db.asignacion.findFirst({
    where: { AND: [{ id }, ver.asignaciones] },
    include: {
      trabajador: true,
      contratoMarco: { include: { obra: true, contratista: true } },
      documentos: { where: ver.documentos, orderBy: { creadoEn: "asc" }, include: { firmas: true } },
      hallazgos: { where: ver.hallazgos, orderBy: { creadoEn: "asc" } },
      correcciones: { where: ver.correcciones, orderBy: { creadaEn: "asc" }, include: { usuario: true } },
    },
  });
  if (!asignacion) return noExiste;
  const { trabajador, contratoMarco } = asignacion;
  const [historia, dias, meses, reclamos, respuestas] = await Promise.all([
    cargarActividad(ver, 2000, asignacion.id),
    db.registroDia.findMany({
      where: { AND: [ver.registrosDia, { asignacionId: asignacion.id, OR: [{ enFicha: true }, { enAsistencia: true }] }] },
      orderBy: { fecha: "asc" },
    }),
    db.cierreMes.findMany({ where: { AND: [ver.cierresMes, { asignacionId: asignacion.id }] }, orderBy: { periodo: "asc" } }),
    db.aviso.findMany({
      where: { AND: [ver.avisos, { clave: { startsWith: `dia-faltante:${asignacion.id}:` } }] },
      orderBy: { clave: "asc" },
    }),
    db.bitacora.findMany({
      where: { AND: [ver.bitacora, { asignacionId: asignacion.id, accion: "responder_reclamo" }] },
      orderBy: { creadaEn: "asc" },
    }),
  ]);
  // La respuesta le llega al trabajador como aviso suyo, que la constructora no lee de vuelta:
  // lo que respondió sale de su propia bitácora.
  const respuestaDe = new Map<string, string>();
  for (const { entrada } of respuestas) {
    const dato = entrada as { fecha?: string; diaFaltante?: boolean; respuesta?: string } | null;
    if (dato?.diaFaltante && dato.fecha && dato.respuesta) respuestaDe.set(dato.fecha, dato.respuesta);
  }
  // La clave del reclamo termina en la fecha; su constancia y su respuesta, no.
  const faltantes = reclamos.filter((aviso) => /:\d{4}-\d{2}-\d{2}$/.test(aviso.clave ?? "")).map((aviso) => {
    const fecha = aviso.clave!.slice(-10);
    return { fecha, reclamadoEn: aviso.creadoEn, texto: aviso.texto, respuesta: respuestaDe.get(fecha) ?? null };
  });

  const nombreDe = new Map(asignacion.documentos.map((documento) => [documento.id, documento.nombre]));
  const evidencia = (cruda: unknown) =>
    (z.array(Evidencia).safeParse(cruda).data ?? [])
      .map((e) => {
        const donde = (e.documentoId && nombreDe.get(e.documentoId)) ?? "contrato marco";
        return e.clase === "cita" ? `«${e.texto}» (${donde}, página ${e.pagina})` : `Falta: ${e.falta}${e.documentoId ? ` (${donde})` : ""}`;
      })
      .join(" | ");

  const fecha = fechaEnChile();
  const lineas: LineaDeCsv[] = [
    ["Respaldo del legajo"],
    [`Al ${fecha}`],
    [],
    ["Trabajador", trabajador.nombre],
    ["RUT", trabajador.rut ? rutConPuntos(trabajador.rut) : ""],
    ["Empleador", contratoMarco.contratista.razonSocial],
    ["Obra", contratoMarco.obra.nombre],
    ["Faena del contrato marco", contratoMarco.faena],
    ["Plazo del contrato marco", `${dia(contratoMarco.fechaInicio)} a ${dia(contratoMarco.fechaTermino)}`],
    ["Veredicto", asignacion.veredicto ? NOMBRE_DE_VEREDICTO[asignacion.veredicto] : "Sin veredicto", cuando(asignacion.veredictoEn)],
    ["Ingreso a la obra", INGRESO[asignacion.ingreso], cuando(asignacion.ingresoDecididoEn)],
    [],
    ["Documentos"],
    ["Documento", "Subido", "Leído por el agente", "Redactado por el agente", "Firmas"],
    ...asignacion.documentos.map((documento) => [
      documento.nombre,
      cuando(documento.creadoEn),
      cuando(documento.leidoEn),
      siNo(documento.origen === "redactado"),
      documento.firmas
        .map((firma) => `${FIRMANTE[firma.firmante] ?? firma.firmante}, ${cuando(firma.firmadaEn)}${firma.simulada ? " (firma simulada)" : ""}`)
        .join(" | "),
    ]),
    [],
    ["Lo que observó el agente"],
    ["Cuándo", "Regla", "Gravedad", "Qué observó", "De dónde salió", "Evidencia", "Estado"],
    ...asignacion.hallazgos.map((hallazgo) => [
      cuando(hallazgo.creadoEn),
      hallazgo.regla,
      NOMBRE_DE_VEREDICTO[hallazgo.gravedad],
      hallazgo.descripcion,
      hallazgo.origen === "codigo" ? "Regla fija" : "Juicio del modelo",
      evidencia(hallazgo.evidencias),
      hallazgo.estado === "abierto" ? "Abierto" : "Cerrado",
    ]),
    [],
    ["Veredictos corregidos por una persona"],
    ["Cuándo", "Quién", "De", "A", "Por qué"],
    ...asignacion.correcciones.map((correccion) => [
      cuando(correccion.creadaEn),
      correccion.usuario.nombre,
      correccion.estadoAnterior ? NOMBRE_DE_VEREDICTO[correccion.estadoAnterior] : "",
      correccion.estadoNuevo ? NOMBRE_DE_VEREDICTO[correccion.estadoNuevo] : "",
      correccion.motivo,
    ]),
    [],
    ["Historia"],
    ["Cuándo", "Quién", "Qué pasó"],
    ...historia.toReversed().map((hecho) => [cuando(hecho.cuando), hecho.autor, hecho.resumen]),
    [],
    ["Días en la obra"],
    ["Día", "Lo declaró su empleador", "Faena declarada", "Marcó asistencia", "Entrada", "Salida", "Respuesta del trabajador", "Lo que dijo", "Respuesta de la constructora"],
    ...dias.map((registro) => [
      dia(registro.fecha),
      siNo(registro.enFicha),
      registro.faenaDeclarada,
      siNo(registro.enAsistencia),
      registro.horaEntrada,
      registro.horaSalida,
      CONFIRMACION[registro.confirmacion],
      registro.comentarioTrabajador,
      registro.respuestaReclamo,
    ]),
    [],
    ["Días que dice que trabajó y no aparecen"],
    ["Día", "Cuándo lo reclamó", "Lo que dijo", "Respuesta de la constructora"],
    ...faltantes.map((reclamo) => [reclamo.fecha, cuando(reclamo.reclamadoEn), reclamo.texto, reclamo.respuesta]),
    [],
    ["Meses cerrados"],
    ["Mes", "Días trabajados", "Días pagados", "Días cotizados"],
    ...meses.map((mes) => [nombreDelMes(mes.periodo), mes.diasTrabajados, mes.diasPagados, mes.diasCotizados]),
  ];

  await db.bitacora.create({
    data: {
      obraId: contratoMarco.obraId,
      actor: "persona",
      usuarioId: sesion.quien.usuarioId,
      accion: "descargar_respaldo",
      contratoMarcoId: contratoMarco.id,
      asignacionId: asignacion.id,
      entrada: { fecha },
    },
  });
  return descargaDeCsv(enCsv(lineas), `legajo-${asignacion.id}-${fecha}.csv`);
}
