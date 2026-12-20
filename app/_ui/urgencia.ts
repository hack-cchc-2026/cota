import { esFecha, fechaEnChile, fechaLarga } from "@/lib/reglas/fechas";

/**
 * Cuánto apura arreglar lo que detiene a un trabajador nuevo. Sale de una sola cuenta: los días
 * que faltan para que empiece según su contrato. Sin el arreglo no pasa la portería, así que si
 * entra en tres días o menos (un viernes para el lunes) es urgente. Criterio por confirmar con
 * obra: está anotado en docs/decisiones-demo.md.
 */
export const DIAS_PARA_URGENTE = 3;

/** Para ordenar la lista: lo urgente, lo de esta semana y lo que puede esperar. */
export type Plazo = "urgente" | "semana" | "despues";
export type Urgencia = { urgente: boolean; plazo: Plazo; texto: string; corto: string };

const UN_DIA = 86_400_000;
const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / UN_DIA);
// «lunes 21 de diciembre» → «lunes 21» si es esta semana; si no, «5 de enero».
const diaDeLaSemana = (fecha: string) => fechaLarga(fecha).replace(/ de \S+$/, "");
const diaDelMes = (fecha: string) => fechaLarga(fecha).replace(/^\S+ /, "");

export function urgenciaDe(inicio: string | null, hoy: string = fechaEnChile()): Urgencia {
  if (!inicio || !esFecha(inicio)) {
    return {
      urgente: false,
      plazo: "despues",
      texto: "Su contrato no dice cuándo empieza: arréglalo antes de que llegue a la obra.",
      corto: "sin fecha de inicio",
    };
  }
  const faltan = diasEntre(hoy, inicio);
  if (faltan < 0) {
    return { urgente: true, plazo: "urgente", texto: "Urgente: su contrato ya empezó y sin esto no pasa la portería.", corto: "urgente, ya empezó" };
  }
  if (faltan === 0) {
    return { urgente: true, plazo: "urgente", texto: "Urgente: empieza hoy y sin esto no pasa la portería.", corto: "urgente, entra hoy" };
  }
  if (faltan <= DIAS_PARA_URGENTE) {
    return {
      urgente: true,
      plazo: "urgente",
      texto: `Urgente: entra el ${fechaLarga(inicio)} y sin esto no pasa la portería.`,
      corto: `urgente, entra el ${diaDeLaSemana(inicio)}`,
    };
  }
  const semana = faltan <= 7;
  return {
    urgente: false,
    plazo: semana ? "semana" : "despues",
    texto: `Se puede arreglar en los próximos días: entra el ${fechaLarga(inicio)}.`,
    corto: `entra el ${semana ? diaDeLaSemana(inicio) : diaDelMes(inicio)}`,
  };
}

/** Lo que el agente leyó en un documento: el valor de un campo, o null si no lo encontró. */
export function datoLeido(lectura: unknown, campo: string): string | null {
  if (!lectura || typeof lectura !== "object" || !("datos" in lectura) || !Array.isArray(lectura.datos)) return null;
  const dato = (lectura.datos as unknown[]).find(
    (d): d is { campo: string; valor: unknown } => typeof d === "object" && d !== null && "campo" in d && d.campo === campo,
  );
  return typeof dato?.valor === "string" && dato.valor.trim() ? dato.valor.trim() : null;
}
