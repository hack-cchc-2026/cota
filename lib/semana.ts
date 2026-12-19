import { z } from "zod";

// La semana del agente: lo que hizo en siete días, contado por el código. El modelo solo redacta
// con estos números, y el resguardo de este archivo comprueba que no invente ninguno.

export const DIA = 24 * 60 * 60 * 1000;
export const SEMANA = 7 * DIA;

export const Pendiente = z.object({
  titulo: z.string(),
  /** Quién tiene que moverse ahora: «Pinturas Soto», «el administrador de obra». */
  quien: z.string(),
  dias: z.int(),
});
export type Pendiente = z.infer<typeof Pendiente>;

export const NumerosDeLaSemana = z.object({
  documentosRevisados: z.int(),
  veredictos: z.object({ apto: z.int(), observado: z.int(), no_apto: z.int() }),
  casosAbiertos: z.int(),
  casosCerrados: z.int(),
  escalados: z.int(),
  propuestasAprobadas: z.int(),
  propuestasRechazadas: z.int(),
  criteriosNuevos: z.int(),
  avisosEnviados: z.int(),
  /** Casos que esperan respuesta de alguien, con los días que llevan sin moverse. */
  sinRespuesta: z.array(Pendiente),
  /** Lo que el agente no pudo resolver solo: escalado o esperando que alguien apruebe. */
  enOtrasManos: z.array(Pendiente.extend({ porque: z.enum(["escalado", "aprobacion"]) })),
});
export type NumerosDeLaSemana = z.infer<typeof NumerosDeLaSemana>;

/** La semana que termina en `hasta` y la anterior a ella. */
export function ventanas(hasta: Date) {
  const desde = new Date(hasta.getTime() - SEMANA);
  return { esta: { desde, hasta }, anterior: { desde: new Date(desde.getTime() - SEMANA), hasta: desde } };
}

/** Días completos entre dos momentos, nunca negativos. */
export const diasEntre = (antes: Date, despues: Date) => Math.max(0, Math.floor((despues.getTime() - antes.getTime()) / DIA));

const veredictosDe = (n: NumerosDeLaSemana) => n.veredictos.apto + n.veredictos.observado + n.veredictos.no_apto;

/** Lo que cambió respecto de la semana anterior, en las cifras que se muestran arriba. */
export function comparar(esta: NumerosDeLaSemana, anterior: NumerosDeLaSemana | null) {
  if (!anterior) return null;
  return {
    documentosRevisados: esta.documentosRevisados - anterior.documentosRevisados,
    casosCerrados: esta.casosCerrados - anterior.casosCerrados,
    escalados: esta.escalados - anterior.escalados,
    veredictos: veredictosDe(esta) - veredictosDe(anterior),
  };
}
export type Comparacion = ReturnType<typeof comparar>;

const plural = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

/**
 * La línea honesta: lo que no pude resolver solo y a quién se lo pasé. La escribe el código, no el
 * modelo, para que nunca se suavice.
 */
/**
 * A quién espera un caso, dicho para quien lee el resumen: su propia empresa es «usted».
 * Si el trabajador tiene los papeles en regla y solo le falta que aprueben su ingreso, espera a
 * la constructora, diga lo que diga la propuesta. Si no, lo dice la propuesta del caso; sin
 * propuesta, el agente le pidió algo al contratista.
 */
export function aQuienEspera(
  caso: { decide?: "mandante" | "contratista"; faltaAprobarIngreso?: boolean },
  leeContratista: boolean,
  contratista: string,
): string {
  if (caso.faltaAprobarIngreso || caso.decide === "mandante") return leeContratista ? "la constructora" : "usted";
  return leeContratista ? "usted" : contratista;
}

export function lineaHonesta({ enOtrasManos, sinRespuesta }: NumerosDeLaSemana): string {
  if (enOtrasManos.length === 0 && sinRespuesta.length === 0) {
    return "No me quedó nada pegado: lo que abrí esta semana lo pude llevar yo.";
  }
  const partes: string[] = [];
  const escalados = enOtrasManos.filter((p) => p.porque === "escalado");
  const porAprobar = enOtrasManos.filter((p) => p.porque === "aprobacion");
  if (escalados.length > 0) {
    const a = escalados[0]!.quien === "usted" ? "a usted" : `al ${escalados[0]!.quien.replace(/^el /, "")}`;
    partes.push(`${plural(escalados.length, "caso lo escalé", "casos los escalé")} ${a} (${escalados.map((p) => p.titulo).join("; ")})`);
  }
  const porQuien = new Map<string, Pendiente[]>();
  for (const p of porAprobar) porQuien.set(p.quien, [...(porQuien.get(p.quien) ?? []), p]);
  for (const [quien, lista] of porQuien) {
    partes.push(`${plural(lista.length, "propuesta espera", "propuestas esperan")} que ${quien} ${lista.length === 1 ? "la decida" : "las decida"}`);
  }
  const masLargo = sinRespuesta.toSorted((a, b) => b.dias - a.dias)[0];
  if (masLargo) {
    const hace = masLargo.dias === 0 ? "desde hoy" : masLargo.dias === 1 ? "hace 1 día" : `hace ${masLargo.dias} días`;
    const responde = masLargo.quien === "usted" ? "usted no ha respondido" : `${masLargo.quien} no responde`;
    partes.push(`«${masLargo.titulo}» está pegado ${hace} porque ${responde}`);
  }
  return `Lo que no pude resolver solo: ${partes.join("; ")}.`;
}

/** El texto que escribe el código cuando no hay modelo, o cuando lo del modelo no pasa el resguardo. */
export function textoDelCodigo(obra: string, n: NumerosDeLaSemana, cambio: Comparacion): { destacado: string; texto: string } {
  const frases = [
    n.documentosRevisados === 0
      ? `Esta semana en ${obra} no llegaron documentos que revisar`
      : `Esta semana en ${obra} revisé ${plural(n.documentosRevisados, "documento", "documentos")}`,
    veredictosDe(n) > 0 &&
      `dejé ${plural(veredictosDe(n), "veredicto", "veredictos")}: ${n.veredictos.apto} apto, ${n.veredictos.observado} observado y ${n.veredictos.no_apto} no apto`,
    `abrí ${plural(n.casosAbiertos, "caso", "casos")} y cerré ${n.casosCerrados}`,
    n.escalados > 0 && `escalé ${n.escalados}`,
  ].filter(Boolean);
  const decisiones =
    n.propuestasAprobadas + n.propuestasRechazadas > 0
      ? ` De mis propuestas, aprobaron ${n.propuestasAprobadas} y rechazaron ${n.propuestasRechazadas}.`
      : "";
  const criterios = n.criteriosNuevos > 0 ? ` Aprendí ${plural(n.criteriosNuevos, "criterio nuevo", "criterios nuevos")} de la obra.` : "";
  const contra =
    cambio && cambio.documentosRevisados !== 0
      ? ` Son ${Math.abs(cambio.documentosRevisados)} documentos ${cambio.documentosRevisados > 0 ? "más" : "menos"} que la semana anterior.`
      : "";
  const texto = `${frases.join(", ")}.${decisiones}${criterios}${contra}`;
  const pegado = n.sinRespuesta.toSorted((a, b) => b.dias - a.dias)[0];
  const destacado = pegado
    ? pegado.dias === 0
      ? `${pegado.titulo}: espera respuesta.`
      : `${pegado.titulo}: lleva ${plural(pegado.dias, "día", "días")} sin respuesta.`
    : n.escalados > 0
      ? `Escalé ${plural(n.escalados, "cosa", "cosas")} que no pude resolver solo.`
      : `Cerré ${plural(n.casosCerrados, "caso", "casos")} esta semana.`;
  return { destacado, texto };
}

/** Una semana en que el agente no hizo nada y no queda nada pendiente. */
export const sinActividad = (n: NumerosDeLaSemana) =>
  n.documentosRevisados + veredictosDe(n) + n.casosAbiertos + n.casosCerrados + n.escalados + n.avisosEnviados === 0 &&
  n.sinRespuesta.length + n.enOtrasManos.length === 0;

/** Todos los enteros que hay en los datos que recibió el modelo: son los únicos que puede escribir. */
export function cifrasPermitidas(datos: unknown, permitidas = new Set<number>()): Set<number> {
  if (typeof datos === "number" && Number.isInteger(datos)) permitidas.add(Math.abs(datos));
  else if (typeof datos === "string") for (const n of cifrasDe(datos)) permitidas.add(n);
  else if (Array.isArray(datos)) for (const d of datos) cifrasPermitidas(d, permitidas);
  else if (datos && typeof datos === "object") for (const d of Object.values(datos)) cifrasPermitidas(d, permitidas);
  return permitidas;
}

// «Un» y «una» quedan fuera: casi siempre son artículos.
const PALABRAS: Record<string, number> = {
  cero: 0, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10,
  once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, cien: 100,
};

/** Las cifras que aparecen en un texto, escritas con dígitos o con palabras. */
export function cifrasDe(texto: string): number[] {
  const llano = texto.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase();
  const digitos = [...llano.matchAll(/\d+(?:\.\d{3})*/g)].map((m) => Number(m[0].replaceAll(".", "")));
  const palabras = (llano.match(/\p{L}+/gu) ?? []).flatMap((p) => (p in PALABRAS ? [PALABRAS[p]] : []));
  return [...digitos, ...palabras];
}

/** Las cifras del texto que no salen de los datos. Vacío quiere decir que el texto pasa. */
export function cifrasInventadas(texto: string, datos: unknown): number[] {
  const permitidas = cifrasPermitidas(datos);
  return [...new Set(cifrasDe(texto).filter((n) => !permitidas.has(n)))];
}

export type Redaccion = { destacado: string; texto: string };
/** Quien redacta: el modelo en la plataforma, uno de mentira en las pruebas. */
export type Redactar = (pedido: object, correccion: string | null) => Promise<Redaccion>;

/**
 * El modelo redacta; el resguardo revisa que cada cifra del texto esté en los datos. Tiene dos
 * intentos. Si no pasa, o si el modelo no responde, queda el texto que escribe el código.
 */
export async function redactarSemana(
  obra: string,
  numeros: NumerosDeLaSemana,
  cambio: Comparacion,
  redactar: Redactar,
): Promise<Redaccion & { redactadoPor: "modelo" | "codigo"; rechazadas: number[] }> {
  // Los totales de las listas van contados: así el modelo no tiene que contarlos él.
  const totales = {
    casosEsperandoRespuesta: numeros.sinRespuesta.length,
    casosEnOtrasManos: numeros.enOtrasManos.length,
    veredictos: veredictosDe(numeros),
    propuestasDecididas: numeros.propuestasAprobadas + numeros.propuestasRechazadas,
  };
  const pedido = { obra, estaSemana: numeros, totales, cambioContraLaSemanaAnterior: cambio };
  let correccion: string | null = null;
  let rechazadas: number[] = [];
  for (let intento = 0; intento < 2; intento++) {
    let redaccion: Redaccion;
    try {
      redaccion = await redactar(pedido, correccion);
    } catch (error) {
      console.error("El modelo no redactó el resumen de la semana:", error);
      break;
    }
    rechazadas = cifrasInventadas(`${redaccion.destacado} ${redaccion.texto}`, pedido);
    if (rechazadas.length === 0) return { ...redaccion, redactadoPor: "modelo", rechazadas };
    correccion = `Tu texto anterior traía cifras que no están en los datos: ${rechazadas.join(", ")}. Escríbelo de nuevo usando solo las cifras del pedido.`;
  }
  return { ...textoDelCodigo(obra, numeros, cambio), redactadoPor: "codigo", rechazadas };
}
