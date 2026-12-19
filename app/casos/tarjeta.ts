import type { Caso } from "@/app/_ui/Caso";
import { fechaCorta } from "@/app/_ui/formato";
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
};

// El color y la palabra del caso salen de en qué está: solo lo escalado va en rojo.
function selloDe(caso: CasoVisto): Pick<Caso, "tono" | "sello"> {
  if (caso.estado === "cerrado") return { tono: "bien", sello: "Cerrado" };
  if (caso.estado === "escalado") return { tono: "mal", sello: "Escalado" };
  if (caso.estado === "esperando_aprobacion") return { tono: "ojo", sello: caso.puedeDecidir ? "Espera tu aprobación" : "Espera una aprobación" };
  if (caso.estado === "esperando_respuesta") return { tono: "ojo", sello: "Espera una respuesta" };
  return { tono: "ojo", sello: "En marcha" };
}

// Hay propuestas que no se aprueban con un botón: el agente recomienda resolver algo antes o no hacer nada.
const SIN_BOTON: AccionPropuesta[] = ["resolver_antes", "no_hacer_nada"];

/** Un caso guardado, puesto en la forma de la tarjeta. El borrador que propone se lee con el alcance de quien mira. */
export async function aTarjeta(caso: CasoVisto, ver: Alcance): Promise<Caso> {
  const documentoId = caso.propuesta?.documentoId ?? null;
  const documento = documentoId ? await db.documento.findFirst({ where: { AND: [ver.documentos, { id: documentoId }] } }) : null;
  const criterio = CriterioAplicado.safeParse(caso.criterioAplicado);
  return {
    id: caso.id,
    titulo: caso.titulo,
    detalle: caso.texto || caso.quePasa,
    ...selloDe(caso),
    consecuencia: caso.consecuencia,
    pasos: caso.pasos.map((paso) => ({ cuando: paso.en, texto: paso.texto })),
    propuesta: caso.propuesta
      ? {
          texto: caso.propuesta.resumen,
          aprobar: APROBAR[caso.propuesta.accion],
          decide: caso.puedeDecidir && !SIN_BOTON.includes(caso.propuesta.accion),
          laDecide: SIN_BOTON.includes(caso.propuesta.accion)
            ? undefined
            : caso.propuesta.decide === "contratista"
              ? (caso.contratista ?? "el contratista")
              : "la constructora",
          nota: caso.propuesta.accion === "enviar_a_firma" ? "En esta demostración la firma es simulada." : undefined,
        }
      : null,
    siNoRespondes: [caso.plazo ? `El ${fechaCorta(caso.plazo)}:` : "", caso.siguientePaso ?? "Sigo el caso hasta que se cierre."].filter(Boolean).join(" "),
    documentos: documento ? [{ id: documento.id, nombre: documento.nombre, texto: await textoDe(documento) }] : [],
    reglaAplicada: criterio.success ? criterio.data.texto : undefined,
  };
}
