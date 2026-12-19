import type { Celda } from "@/lib/expediente/filas";
import { seTrabaja, sumarDias } from "@/lib/reglas/calendario";
import type { EstadoIngreso, EstadoVeredicto } from "@/prisma/generated/enums";

// El plan de una meta, hacia atrás desde la fecha en que tienen que entrar. Todo se cuenta aquí,
// con lo que ya dicen el legajo y los veredictos: el modelo solo lo explica y propone.
//
// Los plazos, en días hábiles antes de la fecha de la meta:
// - los datos y el legajo de una persona que todavía no está cargada: 3 días antes;
// - cada papel que falta, que hay que firmar o que hay que corregir: 2 días antes, para que el
//   agente lo revise y la constructora alcance a aprobar;
// - la aprobación del ingreso, que da la constructora: el día hábil anterior.
// Pasado el plazo todavía se puede llegar si se entrega hasta el día hábil anterior (aprobación
// el mismo día de la meta). Pasado ese límite, esa persona no entra en la fecha.

const LUNES_A_VIERNES = {
  dias: new Map([0, 1, 2, 3, 4].map((dia) => [dia, { desde: 480, hasta: 1080 }])),
  completo: true,
};

export const esHabil = (fecha: string) => seTrabaja(fecha, { horario: LUNES_A_VIERNES });

/** El día hábil que está `n` días hábiles antes de la fecha. */
export function habilAntes(fecha: string, n: number): string {
  let dia = fecha;
  for (let restantes = n; restantes > 0; ) {
    dia = sumarDias(dia, -1);
    if (esHabil(dia)) restantes -= 1;
  }
  return dia;
}

/** El día hábil que está `n` días hábiles después de la fecha (con 0, la misma si es hábil). */
export function habilDespues(fecha: string, n: number): string {
  let dia = fecha;
  while (!esHabil(dia)) dia = sumarDias(dia, 1);
  for (let restantes = n; restantes > 0; ) {
    dia = sumarDias(dia, 1);
    if (esHabil(dia)) restantes -= 1;
  }
  return dia;
}

export const ANTES = { datos: 3, papeles: 2, aprobacion: 1 } as const;

export type QuienEntrega = "contratista" | "trabajador" | "constructora" | "agente";

export type Pendiente = {
  /** Lo identifica dentro de la persona: `contrato_trabajo:falta`, `aprobacion`. */
  clave: string;
  /** Qué falta, en pocas palabras: «Subir el contrato de trabajo». */
  que: string;
  entrega: QuienEntrega;
  /** AAAA-MM-DD: para cuándo tiene que estar. */
  plazo: string;
  /** AAAA-MM-DD: después de esta fecha ya no se llega a la meta. */
  limite: string;
};

export type PersonaDeLaMeta = {
  asignacionId: string;
  nombre: string;
  ingreso: EstadoIngreso;
  veredicto: EstadoVeredicto | null;
  veredictoRazon: string | null;
  enRevision: boolean;
  celdas: Record<string, Celda>;
};

/** `lista`: ya puede entrar. `en_plazo`: falta algo y hay tiempo. `atrasada`: se pasó un plazo pero aún llega. `no_llega`: ya no entra en la fecha. */
export type EstadoDePersona = "lista" | "en_plazo" | "atrasada" | "no_llega";

export type AvanceDePersona = {
  asignacionId: string | null;
  nombre: string;
  estado: EstadoDePersona;
  pendientes: Pendiente[];
  /** El plazo más cercano de lo que le falta, o null si está lista. */
  proximoPlazo: string | null;
};

export type Alternativa =
  | { tipo: "entrar_con_menos"; cantidad: number }
  | { tipo: "mover_fecha"; fecha: string }
  | { tipo: "reemplazar"; asignacionId: string; nombre: string; en: string };

export type AvanceDeLaMeta = {
  hoy: string;
  fecha: string;
  cantidad: number;
  /** Personas cargadas en la meta más los cupos que todavía no tienen datos. */
  personas: AvanceDePersona[];
  listas: number;
  /** Las que pueden llegar si se cumple cada plazo: listas, en plazo y atrasadas. */
  posibles: number;
  sinDatos: number;
  /** `cumplida`: ya están todas. `en_camino`: hay tiempo. `en_riesgo`: alguien se atrasó. `no_alcanza`: alguien ya no llega. `vencida`: pasó la fecha. */
  estado: "cumplida" | "en_camino" | "en_riesgo" | "no_alcanza" | "vencida";
  /** Solo cuando la meta ya no se cumple completa. */
  alternativas: Alternativa[];
};

const CONTRATO = "contrato_trabajo";

function nombreDePapel(clave: string, nombres: Record<string, string>) {
  const nombre = nombres[clave] ?? clave;
  return clave === CONTRATO ? "el contrato de trabajo" : nombre.charAt(0).toLowerCase() + nombre.slice(1);
}

/** Lo que le falta a una persona cargada para poder entrar, cada cosa con su plazo. */
export function pendientesDe(persona: PersonaDeLaMeta, fecha: string, nombres: Record<string, string>): Pendiente[] {
  if (persona.ingreso === "aprobado") return [];
  const papeles = habilAntes(fecha, ANTES.papeles);
  const aprobacion = habilAntes(fecha, ANTES.aprobacion);
  const deContratista = { entrega: "contratista" as const, plazo: papeles, limite: aprobacion };
  const pendientes: Pendiente[] = [];
  for (const [clave, celda] of Object.entries(persona.celdas)) {
    const papel = nombreDePapel(clave, nombres);
    if (celda.estado === "falta") pendientes.push({ clave: `${clave}:falta`, que: `Subir ${papel}`, ...deContratista });
    else if (celda.estado === "sin_firma") {
      pendientes.push({
        clave: `${clave}:firma`,
        que: `Firmar ${papel}${celda.detalle ? ` (${celda.detalle.replace(/^No firmó: /, "falta: ")})` : ""}`,
        ...deContratista,
        entrega: /trabajador/i.test(celda.detalle ?? "") ? "trabajador" : "contratista",
      });
    } else if (celda.estado === "con_observacion") {
      pendientes.push({
        clave: `${clave}:corregir`,
        que: `Corregir ${papel}${celda.detalle ? `: ${celda.detalle}` : ""}`,
        ...deContratista,
      });
    } else if (celda.estado === "en_revision") {
      pendientes.push({ clave: `${clave}:revision`, que: `Revisión de ${papel}`, entrega: "agente", plazo: papeles, limite: aprobacion });
    }
  }
  if (persona.ingreso === "rechazado" && pendientes.length === 0) {
    pendientes.push({ clave: "rechazado", que: "Corregir lo que hizo rechazar su ingreso", ...deContratista });
  } else if (pendientes.length === 0 && persona.veredicto && persona.veredicto !== "apto") {
    pendientes.push({
      clave: "veredicto",
      que: `Corregir lo observado${persona.veredictoRazon ? `: ${persona.veredictoRazon}` : ""}`,
      ...deContratista,
    });
  } else if (pendientes.length === 0 && !persona.veredicto) {
    pendientes.push({ clave: "revision", que: "Revisión del legajo", entrega: "agente", plazo: papeles, limite: aprobacion });
  }
  pendientes.push({ clave: "aprobacion", que: "Aprobar el ingreso", entrega: "constructora", plazo: aprobacion, limite: fecha });
  return pendientes;
}

function estadoDe(pendientes: Pendiente[], hoy: string): EstadoDePersona {
  if (pendientes.length === 0) return "lista";
  if (pendientes.some((p) => hoy > p.limite)) return "no_llega";
  if (pendientes.some((p) => hoy > p.plazo)) return "atrasada";
  return "en_plazo";
}

/**
 * Cuánto le falta a la meta, persona por persona. Los cupos sin persona cargada cuentan como
 * «faltan los datos». Si alguien ya no llega, trae las alternativas que el código puede ofrecer.
 */
export function avanceDeLaMeta({
  hoy,
  fecha,
  cantidad,
  personas,
  nombres,
  reemplazos = [],
}: {
  hoy: string;
  fecha: string;
  cantidad: number;
  personas: PersonaDeLaMeta[];
  /** El nombre de cada papel del legajo, por su clave. */
  nombres: Record<string, string>;
  /** Gente del mismo contrato marco, ya aprobada y fuera de la meta, que podría entrar en su lugar. */
  reemplazos?: { asignacionId: string; nombre: string }[];
}): AvanceDeLaMeta {
  const avance: AvanceDePersona[] = personas.slice(0, cantidad).map((persona) => {
    const pendientes = pendientesDe(persona, fecha, nombres);
    return {
      asignacionId: persona.asignacionId,
      nombre: persona.nombre,
      estado: estadoDe(pendientes, hoy),
      pendientes,
      proximoPlazo: pendientes.map((p) => p.plazo).sort()[0] ?? null,
    };
  });
  const sinDatos = Math.max(0, cantidad - avance.length);
  for (let i = 0; i < sinDatos; i++) {
    const pendientes: Pendiente[] = [
      {
        clave: "datos",
        que: "Cargar sus datos, su contrato y los papeles del legajo",
        entrega: "contratista",
        plazo: habilAntes(fecha, ANTES.datos),
        limite: habilAntes(fecha, ANTES.aprobacion),
      },
      { clave: "aprobacion", que: "Aprobar el ingreso", entrega: "constructora", plazo: habilAntes(fecha, ANTES.aprobacion), limite: fecha },
    ];
    avance.push({
      asignacionId: null,
      nombre: `Persona ${avance.length + 1} (sin datos)`,
      estado: estadoDe(pendientes, hoy),
      pendientes,
      proximoPlazo: pendientes[0]!.plazo,
    });
  }

  const listas = avance.filter((p) => p.estado === "lista").length;
  const noLlegan = avance.filter((p) => p.estado === "no_llega");
  const posibles = avance.length - noLlegan.length;
  const estado =
    listas === cantidad
      ? "cumplida"
      : hoy > fecha
        ? "vencida"
        : noLlegan.length > 0
          ? "no_alcanza"
          : avance.some((p) => p.estado === "atrasada")
            ? "en_riesgo"
            : "en_camino";

  const alternativas: Alternativa[] = [];
  if (estado === "no_alcanza") {
    alternativas.push({ tipo: "entrar_con_menos", cantidad: posibles });
    // Lo más rápido que alguien que no llega puede quedar listo: entrega hoy o mañana, se aprueba
    // al día hábil siguiente.
    const dias = noLlegan.some((p) => p.asignacionId === null) ? ANTES.datos : ANTES.papeles;
    alternativas.push({ tipo: "mover_fecha", fecha: habilDespues(hoy, dias) });
    noLlegan.slice(0, reemplazos.length).forEach((persona, i) => {
      alternativas.push({ tipo: "reemplazar", asignacionId: reemplazos[i]!.asignacionId, nombre: reemplazos[i]!.nombre, en: persona.nombre });
    });
  }
  return { hoy, fecha, cantidad, personas: avance, listas, posibles, sinDatos, estado, alternativas };
}

/** «si falta X el viernes, el lunes entran 4»: lo que pasa con la cuenta si esta persona no llega. */
export function siNoLlega(avance: AvanceDeLaMeta, persona: AvanceDePersona): number {
  return avance.posibles - (persona.estado === "no_llega" ? 0 : 1);
}

/**
 * Qué toca hacer hoy con una persona que no está lista: abrir su caso, recordar porque el plazo
 * es hoy o mañana, avisar que se atrasó, o nada. `anterior` es su estado en la última revisión.
 */
export function quePasaHoy(
  persona: AvanceDePersona,
  hoy: string,
  anterior: { tieneCaso: boolean; estado: EstadoDePersona | null; avisadoPara: string | null },
): "abrir" | "recordar" | "atraso" | "no_llega" | "nada" {
  if (persona.estado === "lista") return "nada";
  if (!anterior.tieneCaso) return "abrir";
  if (persona.estado === "no_llega" && anterior.estado !== "no_llega") return "no_llega";
  if (persona.estado === "atrasada" && anterior.estado !== "atrasada" && anterior.estado !== "no_llega") return "atraso";
  const plazo = persona.proximoPlazo;
  if (plazo && persona.estado === "en_plazo" && plazo <= habilDespues(sumarDias(hoy, 1), 0) && anterior.avisadoPara !== plazo) {
    return "recordar";
  }
  return "nada";
}

/**
 * Cuando una persona está en dos metas activas, su caso lo lleva la meta más próxima: si no,
 * le llegan dos casos por lo mismo. Devuelve, por cada persona, la meta que la sigue.
 */
export function metaQueSigue(
  metas: { id: string; fecha: string; creadoEn: Date; asignaciones: string[] }[],
): Map<string, string> {
  const orden = [...metas].sort(
    (a, b) => a.fecha.localeCompare(b.fecha) || a.creadoEn.getTime() - b.creadoEn.getTime(),
  );
  const quien = new Map<string, string>();
  for (const meta of orden) for (const id of meta.asignaciones) if (!quien.has(id)) quien.set(id, meta.id);
  return quien;
}
