import type { Caso } from "@/app/_ui/Caso";
import { juntarIntentos } from "@/app/_ui/intentos";
import { fechaCorta } from "@/app/_ui/formato";
import { hechosDe, type Historia } from "@/app/_ui/historia";
import { textoDe } from "@/app/legajo/[id]/datos";
import type { CasoVisto } from "@/lib/casos";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { CriterioAplicado, type AccionPropuesta } from "@/lib/tipos/caso";

const APROBAR: Record<AccionPropuesta, string> = {
  enviar_a_firma: "Enviar a firma",
  pedir_documento: "Pedir el documento",
  resolver_antes: "De acuerdo",
  no_hacer_nada: "De acuerdo",
  confirmar_acuerdo: "Confirmar el acuerdo",
  aceptar_contrapropuesta: "Aceptar",
  suspender_ingreso: "Suspender el ingreso",
  levantar_suspension: "Levantar la suspensión",
};

const FIRMANTE = { trabajador: "el trabajador", empleador: "el empleador" } as const;

// El color y la palabra del caso salen de en qué está: solo lo escalado va en rojo.
function selloDe(caso: CasoVisto): Pick<Caso, "tono" | "sello"> {
  if (caso.estado === "cerrado") return { tono: "bien", sello: "Cerrado" };
  if (caso.estado === "escalado") return { tono: "mal", sello: "Escalado" };
  if (caso.estado === "esperando_aprobacion") return { tono: "ojo", sello: caso.puedeDecidir ? "Espera tu aprobación" : "Espera una aprobación" };
  // Aprobado el envío a firma, el caso sigue abierto hasta que el agente compruebe la firma.
  if (caso.estado === "esperando_respuesta" && caso.propuesta?.accion === "enviar_a_firma") return { tono: "ojo", sello: "Esperando firma" };
  // Suspendido el ingreso, el caso sigue hasta que el trabajador esté en regla y se levante.
  if (caso.estado === "esperando_respuesta" && caso.propuesta?.accion === "suspender_ingreso") return { tono: "mal", sello: "Ingreso suspendido" };
  if (caso.estado === "esperando_respuesta") return { tono: "ojo", sello: "Espera una respuesta" };
  return { tono: "ojo", sello: "En marcha" };
}

// Hay propuestas que no se aprueban con un botón: el agente recomienda resolver algo antes o no hacer nada.
const SIN_BOTON: AccionPropuesta[] = ["resolver_antes", "no_hacer_nada"];

/** De quién es el caso y dónde: «Pinturas Soto Limitada, Edificio Torre B». */
export const lugarDe = ({ contratista, obra }: CasoVisto) => [contratista, obra].filter(Boolean).join(", ");

/** La persona que aprobó, si una aprobó: es el respaldo de lo que el agente ejecutó. */
function aprobadoPor(caso: CasoVisto): string | undefined {
  const paso = caso.pasos.findLast(({ actor, texto }) => actor === "persona" && /aprob/i.test(texto));
  return paso?.texto.match(/^(.*?)\s+aprob/i)?.[1];
}

const decideOtro = (caso: CasoVisto) => (caso.propuesta?.decide === "contratista" ? (caso.contratista ?? "el contratista") : "la constructora");

/** Qué espera el caso en este momento, dicho para quien mira. */
function ahoraDe(caso: CasoVisto, sinBoton: boolean, rechazada: boolean): Historia["ahora"] {
  if (caso.estado === "cerrado") return null;
  if (rechazada) return { tono: "espera", texto: "El agente prepara otra propuesta" };
  if (caso.estado === "escalado") return { tono: "mal", texto: "Escalado al administrador de obra, que decide cómo seguir" };
  if (caso.estado === "esperando_aprobacion" && !sinBoton) {
    return caso.puedeDecidir ? { tono: "tuyo", texto: "Espera tu respuesta" } : { tono: "espera", texto: `Espera la respuesta de ${decideOtro(caso)}` };
  }
  const { sello, tono } = selloDe(caso);
  return caso.estado === "esperando_respuesta" ? { tono: tono === "mal" ? "mal" : "espera", texto: sello } : { tono: "espera", texto: "El agente sigue el caso" };
}

/** Qué viene después: el plazo y lo que hace el agente ese día. */
function despuesDe(caso: CasoVisto, sinBoton: boolean, rechazada: boolean): Historia["despues"] {
  if (caso.estado === "cerrado" || rechazada || !caso.siguientePaso) return null;
  // Ya aprobado un envío a firma o una suspensión, lo guardado dice qué falta, no qué pasa si nadie responde.
  const faltaAlgo = caso.estado === "esperando_respuesta" && ["enviar_a_firma", "suspender_ingreso"].includes(caso.propuesta?.accion ?? "");
  const rotulo = faltaAlgo || caso.estado === "escalado" ? "Lo que falta" : caso.puedeDecidir && !sinBoton ? "Si no respondes" : "Si nadie responde";
  return {
    // El plazo es un día sin hora: a mediodía cae en el mismo día también visto desde Chile.
    cuando: caso.plazo && new Date(caso.plazo.getTime() + 12 * 3_600_000),
    rotulo,
    texto: caso.siguientePaso.replace(/([^.!?])\s*$/, "$1."),
  };
}

/**
 * Un caso guardado, puesto en la forma de la tarjeta. El borrador que propone se lee con el
 * alcance de quien mira; sin alcance no se lee, que es lo que basta para una lista.
 */
export async function aTarjeta(caso: CasoVisto, ver?: Alcance): Promise<Caso> {
  const documentoId = caso.propuesta?.documentoId ?? null;
  const documento = documentoId && ver ? await db.documento.findFirst({ where: { AND: [ver.documentos, { id: documentoId }] }, include: { firmas: true } }) : null;
  const criterio = CriterioAplicado.safeParse(caso.criterioAplicado);
  const sinBoton = caso.propuesta ? SIN_BOTON.includes(caso.propuesta.accion) : false;
  // Un caso que volvió a «abierto» con una propuesta de aprobar es uno que alguien rechazó: esa
  // propuesta ya no espera a nadie, y el agente prepara otra.
  const propuesta = caso.estado === "abierto" && !sinBoton ? null : caso.propuesta;
  const rechazada = caso.propuesta !== null && propuesta === null;
  const pasos = caso.pasos.map((paso) => ({ cuando: paso.en, texto: paso.texto, dePersona: paso.actor === "persona", clave: paso.clave }));
  return {
    id: caso.id,
    titulo: caso.titulo,
    lugar: lugarDe(caso),
    detalle: caso.texto || caso.quePasa,
    ...selloDe(caso),
    consecuencia: caso.consecuencia,
    // Los intentos repetidos en la portería se leen en una línea.
    pasos: juntarIntentos(pasos),
    historia: {
      hechos: hechosDe({ abiertoEn: caso.abiertoEn, cerradoEn: caso.estado === "cerrado" ? caso.cerradoEn : null, pasos: juntarIntentos(pasos) }),
      ahora: ahoraDe(caso, sinBoton, rechazada),
      despues: despuesDe(caso, sinBoton, rechazada),
    },
    cierre: caso.estado === "cerrado" ? { texto: caso.cierre ?? "El caso quedó cerrado.", aprobo: aprobadoPor(caso) } : undefined,
    propuesta: propuesta
      ? {
          texto: propuesta.resumen,
          aprobar: APROBAR[propuesta.accion],
          decide: caso.puedeDecidir && !sinBoton,
          // Solo se nombra a quien decide cuando la propuesta espera a la otra parte.
          laDecide:
            caso.estado === "esperando_aprobacion" && !caso.puedeDecidir && !sinBoton
              ? propuesta.decide === "contratista"
                ? (caso.contratista ?? "el contratista")
                : "la constructora"
              : undefined,
          // Quien decide es de un lado; lo que proponga en cambio le llega al otro.
          otraParte: propuesta.decide === "contratista" ? "la constructora" : (caso.contratista ?? "el contratista"),
          nota: propuesta.accion === "enviar_a_firma" ? "En esta demostración la firma es simulada." : undefined,
        }
      : null,
    siNoRespondes: rechazada
      ? "Vuelvo a proponer tomando en cuenta lo que se respondió."
      : [
          // El texto puede llegar sin punto final; sin él, el plazo queda pegado a la frase.
          (caso.siguientePaso ?? "Sigo el caso hasta que se cierre.").replace(/([^.!?])\s*$/, "$1."),
          caso.plazo ? `Plazo: ${fechaCorta(caso.plazo)}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
    documentos: documento && propuesta ? [{ id: documento.id, nombre: documento.nombre, texto: await textoDe(documento), firmas: documento.firmas.map(({ firmante }) => FIRMANTE[firmante]) }] : [],
    reglaAplicada: criterio.success ? criterio.data.texto : undefined,
  };
}
