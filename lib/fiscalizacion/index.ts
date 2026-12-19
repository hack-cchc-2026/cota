import { z } from "zod";
import { casosDe } from "@/lib/casos";
import { db } from "@/lib/db";
import { COLUMNAS, expedienteDeObra } from "@/lib/expediente";
import { cierreDelMes, primerDia } from "@/lib/mes";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { fechaEnChile } from "@/lib/reglas";
import { vigenciasDelLegajo } from "@/lib/vencimientos";
import { faltantesDe } from "./faltantes";

export * from "./faltantes";

const Lectura = z.object({
  datos: z.array(z.object({ campo: z.string(), valor: z.string() })).optional(),
  firmas: z.array(z.object({ quien: z.string(), presente: z.boolean() })).optional(),
});

const dato = (lectura: unknown, campo: string) =>
  Lectura.safeParse(lectura).data?.datos?.find((d) => d.campo === campo)?.valor ?? null;

/**
 * Todo lo que la constructora tiene de cada trabajador de una obra, ordenado para mostrarlo en
 * una fiscalización: contrato y anexos con sus firmas, los papeles del legajo con su estado y
 * vencimiento, los días del mes contra lo pagado y cotizado, los avisos, los casos y las
 * retenciones. Solo lo que el alcance de quien mira deja ver; nunca previsión, salud ni banco.
 * Devuelve null si quien mira no es de la constructora o no ve la obra.
 */
export async function carpetaDeFiscalizacion(
  quien: Quien,
  obraId: string,
  { periodo, contratoMarcoId }: { periodo: string; contratoMarcoId?: string },
) {
  if (!puede(quien, "preparar_fiscalizacion")) return null;
  const ver = alcance(quien);
  const expediente = await expedienteDeObra(ver, obraId);
  if (!expediente) return null;
  const hoy = fechaEnChile();
  const grupos = expediente.grupos.filter((g) => !contratoMarcoId || g.contratoMarcoId === contratoMarcoId);
  const asignacionIds = grupos.flatMap((g) => g.filas.map((f) => f.asignacionId));
  const [año, mes] = periodo.split("-").map(Number) as [number, number];
  const enElMes = { gte: primerDia(periodo), lt: new Date(Date.UTC(año, mes, 1)) };

  const [contratos, legajos, registros, avisos, abiertos, cerrados, propuestas, cierres] = await Promise.all([
    db.documento.findMany({
      where: { AND: [ver.documentos, { asignacionId: { in: asignacionIds }, tipo: { in: ["contrato_trabajo", "anexo"] } }] },
      orderBy: { creadoEn: "asc" },
      include: { firmas: { where: ver.firmas, orderBy: { firmadaEn: "asc" } } },
    }),
    db.documento.findMany({
      where: { AND: [ver.documentos, { asignacionId: { in: asignacionIds }, origen: "subido", leidoEn: { not: null } }] },
      orderBy: { creadoEn: "desc" },
      select: { id: true, tipo: true, lectura: true, asignacionId: true },
    }),
    db.registroDia.findMany({
      where: { AND: [ver.registrosDia, { asignacionId: { in: asignacionIds }, fecha: enElMes }] },
      select: { asignacionId: true, enFicha: true, enAsistencia: true, confirmacion: true },
    }),
    db.aviso.findMany({
      where: { AND: [ver.avisos, { obraId, OR: [{ asignacionId: { in: asignacionIds } }, { asignacionId: null, contratoMarcoId: { in: grupos.map((g) => g.contratoMarcoId) } }] }] },
      orderBy: { creadoEn: "asc" },
      include: { paraEmpresa: { select: { razonSocial: true } } },
    }),
    casosDe(quien),
    casosDe(quien, { cerrados: true }),
    db.propuesta.findMany({
      where: { AND: [ver.propuestas, { obraId, tipo: { in: ["retencion", "liberacion"] }, contratoMarcoId: { in: grupos.map((g) => g.contratoMarcoId) } }] },
      orderBy: { creadaEn: "asc" },
      include: { decididaPor: { select: { nombre: true, rol: true } }, asignacion: { select: { trabajador: { select: { nombre: true } } } } },
    }),
    Promise.all(grupos.map((g) => cierreDelMes(ver, periodo, g.contratoMarcoId, true))),
  ]);
  const casos = [...abiertos, ...cerrados].filter((c) => c.asignacionId && asignacionIds.includes(c.asignacionId));

  const contratistas = grupos.map((grupo, i) => {
    const cierre = cierres[i];
    const personas = grupo.filas.map((fila) => {
      const propios = contratos.filter((d) => d.asignacionId === fila.asignacionId);
      const vigencias = vigenciasDelLegajo(legajos.filter((d) => d.asignacionId === fila.asignacionId));
      // Un papel vence según su propia lectura; el contrato, según el último anexo que lo prorroga.
      const contratoVence = vigencias.find((v) => v.clase === "contrato_trabajo")?.fecha ?? null;
      const papeles = COLUMNAS.map(({ clave, nombre }) => {
        const celda = fila.celdas[clave]!;
        const vigencia = vigencias.find((v) => v.clase !== "contrato_trabajo" && v.documentoId === celda.documentoId);
        return { ...celda, nombre, vence: vigencia?.fecha ?? null };
      });
      const dias = registros.filter((r) => r.asignacionId === fila.asignacionId);
      const asistencia = {
        diasEnAsistencia: dias.filter((r) => r.enAsistencia).length,
        diasEnFicha: dias.filter((r) => r.enFicha).length,
        diasQueNoCalzan: dias.filter((r) => r.enFicha !== r.enAsistencia).length,
        diasReclamados: dias.filter((r) => r.confirmacion === "no_calza").length,
      };
      const delMes = cierre?.personas.find((p) => p.asignacionId === fila.asignacionId) ?? null;
      const susCasos = casos.filter((c) => c.asignacionId === fila.asignacionId);
      const registro = {
        papeles,
        contratoVence,
        asistencia,
        mes: delMes,
        casosAbiertos: susCasos.filter((c) => c.estado !== "cerrado").length,
      };
      return {
        ...fila,
        ...registro,
        faltantes: faltantesDe(registro, periodo, hoy),
        contratos: propios.map((d) => ({
          documentoId: d.id,
          tipo: d.tipo,
          nombre: d.nombre,
          borrador: d.origen === "redactado",
          inicio: dato(d.lectura, "fecha_inicio"),
          termino: dato(d.lectura, "fecha_termino"),
          firmasLeidas: Lectura.safeParse(d.lectura).data?.firmas ?? [],
          firmasEnLaPlataforma: d.firmas.map((f) => ({ firmante: f.firmante, firmadaEn: f.firmadaEn, simulada: f.simulada })),
        })),
        avisos: avisos
          .filter((a) => a.asignacionId === fila.asignacionId)
          .map((a) => ({ id: a.id, tipo: a.tipo, asunto: a.asunto, para: a.paraEmpresa?.razonSocial ?? "—", en: a.creadoEn, leidoEn: a.leidoEn })),
        casos: susCasos.map((c) => ({
          id: c.id,
          titulo: c.titulo,
          estado: c.estado,
          abiertoEn: c.abiertoEn,
          cerradoEn: c.cerradoEn,
          // Los pasos ya vienen filtrados por rol: el motivo de un rechazo del contratista no está.
          pasos: c.pasos,
        })),
      };
    });
    return {
      contratoMarcoId: grupo.contratoMarcoId,
      contratista: grupo.contratista,
      faena: grupo.faena,
      // Lo que el contratista entrega para cerrar el mes: F30-1 y cotizaciones.
      papelesDelMes: cierre?.papeles ?? [],
      faltanDelMes: cierre?.faltan ?? [],
      avisos: avisos
        .filter((a) => a.asignacionId === null && a.contratoMarcoId === grupo.contratoMarcoId)
        .map((a) => ({ id: a.id, tipo: a.tipo, asunto: a.asunto, para: a.paraEmpresa?.razonSocial ?? "—", en: a.creadoEn, leidoEn: a.leidoEn })),
      retenciones: propuestas
        .filter((p) => p.contratoMarcoId === grupo.contratoMarcoId)
        .map((p) => ({
          id: p.id,
          tipo: p.tipo,
          estado: p.estado,
          monto: p.monto,
          fundamento: p.fundamento,
          trabajador: p.asignacion?.trabajador.nombre ?? null,
          creadaEn: p.creadaEn,
          decididaEn: p.decididaEn,
          decididaPor: p.decididaPor?.nombre ?? null,
          // El motivo que escribió el contratista al decidir es de su lado.
          motivoDecision: p.decididaPor?.rol === "contratista" ? null : p.motivoDecision,
          liberadaEn: p.liberadaEn,
        })),
      personas,
    };
  });

  const personas = contratistas.flatMap((c) => c.personas);
  return {
    obra: expediente.obra,
    periodo,
    generadaEn: new Date(),
    contratistas,
    resumen: {
      trabajadores: personas.length,
      completos: personas.filter((p) => p.faltantes.length === 0).length,
      contratistasConPapelesDelMesFaltantes: contratistas.filter((c) => c.faltanDelMes.length > 0).map((c) => c.contratista),
    },
  };
}
export type CarpetaDeFiscalizacion = NonNullable<Awaited<ReturnType<typeof carpetaDeFiscalizacion>>>;

/**
 * Una línea para la entrada de la constructora: cuántos trabajadores de la obra tienen su
 * registro completo para el mes pasado. Arma la carpeta entera (unas diez consultas), así que
 * se pide una vez por obra, no por trabajador. null si quien mira no puede prepararla.
 */
export async function resumenDeFiscalizacion(quien: Quien, obraId: string, periodo: string) {
  const carpeta = await carpetaDeFiscalizacion(quien, obraId, { periodo });
  if (!carpeta) return null;
  const { trabajadores, completos, contratistasConPapelesDelMesFaltantes } = carpeta.resumen;
  return {
    trabajadores,
    completos,
    conFaltantes: trabajadores - completos,
    contratistasSinPapelesDelMes: contratistasConPapelesDelMesFaltantes,
    lista: completos === trabajadores && contratistasConPapelesDelMesFaltantes.length === 0,
  };
}
