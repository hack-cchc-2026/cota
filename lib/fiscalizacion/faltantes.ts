import { nombreDelMes } from "@/lib/reglas";
import type { Celda } from "@/lib/expediente/filas";

/** Lo que se sabe de un trabajador en el mes revisado, para decir qué le falta. */
export type RegistroDelTrabajador = {
  /** Por documento pedido: su nombre y cómo está, como en el expediente. */
  papeles: (Celda & { nombre: string; vence: string | null })[];
  /** Hasta cuándo vale su contrato, contando los anexos que lo prorrogan. */
  contratoVence: string | null;
  asistencia: { diasEnAsistencia: number; diasEnFicha: number; diasQueNoCalzan: number; diasReclamados: number };
  /** El cierre del mes de esta persona; null si el mes no se ha cerrado para ella. */
  mes: { diasTrabajados: number; diasPagados: number | null; diasCotizados: number | null } | null;
  casosAbiertos: number;
};

/** «2026-12-01» como «01-12-2026», que es como se lee una fecha en un papel. */
export const fechaDeDocumento = (fecha: string) => fecha.split("-").reverse().join("-");

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Lo que le falta al registro de un trabajador para estar completo ante una fiscalización.
 * Nada se calla: un papel que no está, una firma que falta o un mes sin cotizar aparecen aquí.
 */
export function faltantesDe(t: RegistroDelTrabajador, periodo: string, hoy: string): string[] {
  const lista: string[] = [];
  for (const papel of t.papeles) {
    if (papel.estado === "falta") lista.push(`Falta ${papel.nombre.toLowerCase()}`);
    else if (papel.estado === "sin_firma") lista.push(`${papel.nombre}: ${papel.detalle ?? "falta una firma"}`);
    else if (papel.estado === "con_observacion") lista.push(`${papel.nombre} con una observación abierta`);
    else if (papel.estado === "en_revision") lista.push(`${papel.nombre} todavía en revisión`);
    if (papel.vence && papel.vence < hoy) lista.push(`${papel.nombre} vencido el ${fechaDeDocumento(papel.vence)}`);
  }
  if (t.contratoVence && t.contratoVence < hoy) lista.push(`Contrato de trabajo vencido el ${fechaDeDocumento(t.contratoVence)}, sin anexo que lo prorrogue`);

  const mes = nombreDelMes(periodo);
  if (!t.mes) {
    if (t.asistencia.diasEnAsistencia > 0) lista.push(`Sin cierre de ${mes}: no hay días pagados ni cotizados que comparar`);
  } else {
    if (t.mes.diasCotizados == null) lista.push(`Sin cotizaciones de ${mes}`);
    else if (t.mes.diasCotizados < t.mes.diasTrabajados)
      lista.push(`${plural(t.mes.diasTrabajados - t.mes.diasCotizados, "día trabajado", "días trabajados")} sin cotizar en ${mes}`);
    if (t.mes.diasPagados != null && t.mes.diasPagados < t.mes.diasTrabajados)
      lista.push(`${plural(t.mes.diasTrabajados - t.mes.diasPagados, "día trabajado", "días trabajados")} sin pagar en ${mes}`);
  }
  if (t.asistencia.diasQueNoCalzan > 0)
    lista.push(`${plural(t.asistencia.diasQueNoCalzan, "día", "días")} en que la ficha y la asistencia no calzan`);
  if (t.asistencia.diasReclamados > 0)
    lista.push(`${plural(t.asistencia.diasReclamados, "día que el trabajador dice", "días que el trabajador dice")} que no calza`);
  if (t.casosAbiertos > 0) lista.push(`${plural(t.casosAbiertos, "caso abierto", "casos abiertos")}`);
  return lista;
}
