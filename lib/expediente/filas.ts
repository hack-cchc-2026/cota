import { z } from "zod";
import { codigoDePapel } from "@/lib/documentos";
import { PAPELES_EXIGIDOS } from "@/lib/reglas";
import { estaEnRevision } from "@/lib/revision";
import { Evidencia } from "@/lib/tipos";
import type { EstadoIngreso, EstadoVeredicto, OrigenDocumento, TipoDocumento } from "@/prisma/generated/enums";

const CONTRATO = "contrato_trabajo";

/** Los documentos que se piden por trabajador: su contrato y los papeles del legajo. */
export const COLUMNAS: { clave: string; nombre: string }[] = [
  { clave: CONTRATO, nombre: "Contrato de trabajo" },
  ...PAPELES_EXIGIDOS.map(({ nombre }) => ({ clave: codigoDePapel(nombre)!, nombre })),
];

/**
 * `falta`: no está cargado. `en_revision`: se subió después del último veredicto.
 * `sin_firma`: el lector no encontró una firma. `con_observacion`: un hallazgo abierto lo cita.
 */
export type EstadoDePapel = "al_dia" | "falta" | "en_revision" | "sin_firma" | "con_observacion";

export type Celda = { estado: EstadoDePapel; documentoId: string | null; detalle: string | null };

export type Fila = {
  asignacionId: string;
  trabajador: { nombre: string; rut: string | null };
  funcion: string | null;
  veredicto: EstadoVeredicto | null;
  ingreso: EstadoIngreso;
  enRevision: boolean;
  /** Una celda por columna, con la misma clave. */
  celdas: Record<string, Celda>;
  /** Cuántas celdas no están al día. */
  pendientes: number;
  /** Lo demás que hay en su carpeta: anexos y borradores redactados por el agente. */
  otros: { documentoId: string; nombre: string; borrador: boolean }[];
};

export type Resumen = {
  trabajadores: number;
  alDia: number;
  conPendientes: number;
  /** Por columna, cuántos trabajadores no la tienen al día. */
  pendientesPorColumna: Record<string, number>;
};

type DocumentoLeido = {
  id: string;
  tipo: TipoDocumento;
  papel: string | null;
  nombre: string;
  origen: OrigenDocumento;
  creadoEn: Date;
  lectura: unknown;
};

export type AsignacionConPapeles = {
  id: string;
  trabajador: { nombre: string; rut: string | null };
  funcion: string | null;
  veredicto: EstadoVeredicto | null;
  veredictoEn: Date | null;
  ingreso: EstadoIngreso;
  documentos: DocumentoLeido[];
  /** Solo los hallazgos abiertos. */
  hallazgos: { regla: string; descripcion: string; evidencias: unknown }[];
};

// Estas reglas hablan del contrato de trabajo. Un hallazgo suyo puede citar además otro papel
// como apoyo («el derecho a saber sí nombra la obra»), y eso no es una observación a ese papel.
const REGLAS_DEL_CONTRATO = new Set([
  "tiene_contrato",
  "contrato_completo",
  "empleador_es_contratista",
  "lugar_es_la_obra",
  "funcion_cubre_faena",
  "fechas_en_plazo",
  "sueldo_minimo",
  "jornada_en_horario",
]);

const Firmas = z.object({ firmas: z.array(z.object({ quien: z.string(), presente: z.boolean() })) });

const columnaDe = (documento: DocumentoLeido) =>
  documento.tipo === "contrato_trabajo" ? CONTRATO : documento.tipo === "papel_legajo" ? documento.papel : null;

/** La fila de un trabajador: por cada documento pedido, si lo tiene y cómo está. */
export function filaDe(asignacion: AsignacionConPapeles): Fila {
  const evidencias = asignacion.hallazgos.flatMap(({ regla, descripcion, evidencias }) =>
    (z.array(Evidencia).safeParse(evidencias).data ?? []).map((evidencia) => ({ ...evidencia, regla, descripcion })),
  );
  const subidos = asignacion.documentos
    .filter(({ origen }) => origen === "subido")
    .sort((a, b) => b.creadoEn.getTime() - a.creadoEn.getTime());

  const celdas = Object.fromEntries(
    COLUMNAS.map(({ clave }): [string, Celda] => {
      // Si lo subieron más de una vez, vale el último.
      const documento = subidos.find((candidato) => columnaDe(candidato) === clave);
      if (!documento) {
        const pedido = evidencias.find(
          (evidencia) => evidencia.clase === "ausencia" && !evidencia.documentoId && codigoDePapel(evidencia.falta) === clave,
        );
        return [clave, { estado: "falta", documentoId: null, detalle: pedido?.descripcion ?? null }];
      }
      const celda = (estado: EstadoDePapel, detalle: string | null = null): [string, Celda] => [
        clave,
        { estado, documentoId: documento.id, detalle },
      ];
      if (!asignacion.veredictoEn || documento.creadoEn > asignacion.veredictoEn) return celda("en_revision");
      const sinFirmar = (Firmas.safeParse(documento.lectura).data?.firmas ?? []).filter(({ presente }) => !presente);
      if (sinFirmar.length > 0) return celda("sin_firma", `No firmó: ${sinFirmar.map(({ quien }) => quien).join(", ")}`);
      const observado = evidencias.find(
        (evidencia) => evidencia.documentoId === documento.id && (clave === CONTRATO || !REGLAS_DEL_CONTRATO.has(evidencia.regla)),
      );
      return observado ? celda("con_observacion", observado.descripcion) : celda("al_dia");
    }),
  );

  return {
    asignacionId: asignacion.id,
    trabajador: asignacion.trabajador,
    funcion: asignacion.funcion,
    veredicto: asignacion.veredicto,
    ingreso: asignacion.ingreso,
    enRevision: estaEnRevision(asignacion),
    celdas,
    pendientes: Object.values(celdas).filter(({ estado }) => estado !== "al_dia").length,
    otros: asignacion.documentos
      .filter((documento) => documento.origen === "redactado" || !columnaDe(documento))
      .map(({ id, nombre, origen }) => ({ documentoId: id, nombre, borrador: origen === "redactado" })),
  };
}

export function resumir(filas: Fila[]): Resumen {
  const alDia = filas.filter(({ pendientes }) => pendientes === 0).length;
  return {
    trabajadores: filas.length,
    alDia,
    conPendientes: filas.length - alDia,
    pendientesPorColumna: Object.fromEntries(
      COLUMNAS.map(({ clave }) => [clave, filas.filter(({ celdas }) => celdas[clave]!.estado !== "al_dia").length]),
    ),
  };
}
