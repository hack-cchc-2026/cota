import Link from "next/link";
import { db } from "@/lib/db";
import type { Alcance } from "@/lib/permisos";
import { enlace } from "./estilos";
import { cuantos, fechaCorta, momentoCorto, NOMBRE_DE_VEREDICTO } from "./formato";
import { Marca } from "./Marca";

/**
 * La bitácora contada en frases. Cada vez que el agente despierta por un evento deja varias
 * filas, una por herramienta; aquí se juntan en un solo hecho con su resumen y sus pasos.
 * Lo que hace una persona es un hecho por fila.
 */
export type Paso = { cuando: Date; texto: string; rechazo?: string };
export type Hecho = {
  clave: string;
  cuando: Date;
  delAgente: boolean;
  /** Quién lo hizo: «El agente» o el nombre de la persona. */
  autor: string;
  resumen: string;
  asignacionId: string | null;
  trabajador: string | null;
  pasos: Paso[];
};

const objeto = (valor: unknown): Record<string, unknown> =>
  valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);
const texto = (valor: unknown): string | null => (typeof valor === "string" && valor ? valor : null);
const legible = (accion: string) => {
  const frase = accion.replaceAll("_", " ");
  return frase.charAt(0).toUpperCase() + frase.slice(1);
};

const REDACTADO: Record<string, string> = {
  anexo: "un anexo",
  contrato_corregido: "el contrato corregido",
  carta: "una carta",
};
const PROPUESTO: Record<string, string> = {
  proponer_ingreso: "el ingreso",
  proponer_sancion: "una sanción",
  proponer_retencion: "una retención del estado de pago",
};
const CONSULTADO: Record<string, string> = {
  reglas_del_contrato_marco: "Consultó las reglas del contrato marco",
  legajo_del_trabajador: "Abrió el legajo del trabajador",
  ficha_del_dia: "Consultó la ficha del día",
  asistencia_del_dia: "Consultó la asistencia del día",
};

type Fila = {
  accion: string;
  entrada: unknown;
  salida: unknown;
};

function veredictoDe({ salida }: Fila): string | null {
  const resultado = objeto(salida);
  const estado = texto(resultado.estado);
  if (estado && estado in NOMBRE_DE_VEREDICTO) return estado;
  if (!Array.isArray(resultado.hallazgos)) return null;
  const gravedades = resultado.hallazgos.map((hallazgo) => objeto(hallazgo).gravedad);
  return gravedades.includes("no_apto") ? "no_apto" : gravedades.length > 0 ? "observado" : "apto";
}

const nombreDeVeredicto = (estado: string) =>
  NOMBRE_DE_VEREDICTO[estado as keyof typeof NOMBRE_DE_VEREDICTO].toLowerCase();

/** «la ficha y la asistencia del 18 dic 2026», a partir de la fecha que cruzó el agente. */
const diaCruzado = (fila: Fila) => {
  const fecha = texto(objeto(fila.entrada).fecha);
  return `la ficha y la asistencia${fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? ` del ${fechaCorta(new Date(`${fecha}T00:00:00Z`))}` : " del día"}`;
};

/** Un paso del agente, dicho en una frase. */
function pasoDe(fila: Fila): { texto: string; rechazo?: string } {
  const entrada = objeto(fila.entrada);
  const salida = objeto(fila.salida);
  const rechazo = texto(salida.error) ?? undefined;
  const con = (frase: string, intento: string) => (rechazo ? { texto: intento, rechazo } : { texto: frase });

  switch (fila.accion) {
    case "leer_documentos":
      return con(`Leyó ${cuantos(lista(entrada.documentoIds).length, "documento", "documentos")}`, "Intentó leer documentos");
    case "correcciones_de_la_obra": {
      const cuantas = lista(fila.salida).length;
      return con(
        cuantas > 0
          ? `Tomó en cuenta ${cuantos(cuantas, "corrección anterior", "correcciones anteriores")} de la obra`
          : "Buscó correcciones anteriores de la obra y no había",
        "Intentó consultar las correcciones de la obra",
      );
    }
    case "aplicar_reglas_fijas": {
      const hallazgos = lista(salida.hallazgos).length;
      const pendientes = lista(salida.pendientes).length;
      return con(
        `Aplicó las reglas fijas: ${hallazgos === 0 ? "sin hallazgos" : cuantos(hallazgos, "hallazgo", "hallazgos")}${
          pendientes > 0 ? ` y ${cuantos(pendientes, "punto quedó", "puntos quedaron")} para su juicio` : ""
        }`,
        "Intentó aplicar las reglas fijas",
      );
    }
    case "registrar_veredicto": {
      const estado = veredictoDe(fila);
      return con(
        estado ? `Registró el veredicto: ${nombreDeVeredicto(estado)}` : "Registró el veredicto",
        "Intentó registrar el veredicto",
      );
    }
    case "cruzar_dia": {
      const diferencias = lista(salida.nuevos).length;
      return con(
        `Cruzó ${diaCruzado(fila)}: ${diferencias === 0 ? "sin diferencias" : cuantos(diferencias, "diferencia", "diferencias")}`,
        "Intentó cruzar la ficha y la asistencia",
      );
    }
    case "redactar_documento": {
      const que = REDACTADO[texto(entrada.tipo) ?? ""] ?? "un documento";
      const nombre = texto(entrada.nombre);
      return con(`Redactó ${que}${nombre ? `: ${nombre}` : ""}`, `Intentó redactar ${que}`);
    }
    case "enviar_aviso":
    case "recordar":
    case "escalar": {
      const aQuien = fila.accion === "escalar" || entrada.para === "mandante" ? "a la constructora" : "al contratista";
      const verbo = fila.accion === "escalar" ? "Escaló" : fila.accion === "recordar" ? "Envió un recordatorio" : "Envió un aviso";
      const asunto = texto(entrada.asunto);
      return con(`${verbo} ${aQuien}${asunto ? `: ${asunto}` : ""}`, `Intentó avisar ${aQuien}`);
    }
    case "resumir_semana": {
      const para = entrada.para === "contratista" ? "para el contratista" : "de toda la obra";
      return con(`Escribió el resumen de la semana ${para}`, "Intentó escribir el resumen de la semana");
    }
    default: {
      const propuesto = PROPUESTO[fila.accion];
      if (propuesto) return con(`Propuso ${propuesto}. La decide una persona`, `Intentó proponer ${propuesto}`);
      const frase = CONSULTADO[fila.accion] ?? legible(fila.accion);
      return con(frase, frase);
    }
  }
}

/** Lo que resultó de una vuelta completa del agente, en una o dos frases. */
function resumenDelAgente(filas: Fila[], trabajador: string | null, contratista: string | null): string {
  const bien = filas.filter((fila) => !texto(objeto(fila.salida).error));
  const de = (accion: string) => bien.filter((fila) => fila.accion === accion);

  const leidos = de("leer_documentos").reduce((suma, fila) => suma + lista(objeto(fila.entrada).documentoIds).length, 0);
  const estado = de("registrar_veredicto").map(veredictoDe).findLast(Boolean);
  const redactados = de("redactar_documento").map((fila) => REDACTADO[texto(objeto(fila.entrada).tipo) ?? ""] ?? "un documento");
  const avisos = bien.filter(({ accion }) => accion === "enviar_aviso" || accion === "recordar");
  const escalados = de("escalar");
  const propuestas = bien.filter(({ accion }) => accion in PROPUESTO);

  const cruces = de("cruzar_dia");
  const diferencias = cruces.reduce((suma, fila) => suma + lista(objeto(fila.salida).nuevos).length, 0);

  const deQuien = trabajador ? ` de ${trabajador}` : contratista ? ` de ${contratista}` : "";
  const primera = [
    cruces.length > 0
      ? `cruzó ${diaCruzado(cruces[0]!)}${trabajador ? "" : deQuien}: ${
          diferencias === 0 ? "todo calza" : cuantos(diferencias, "diferencia", "diferencias")
        }`
      : null,
    leidos > 0 ? `leyó ${cuantos(leidos, "documento", "documentos")}${deQuien}` : null,
    estado ? `registró el veredicto ${nombreDeVeredicto(estado)}${leidos > 0 ? "" : deQuien}` : null,
  ].filter(Boolean);
  const segunda = [
    redactados.length > 0 ? `redactó ${redactados.length === 1 ? redactados[0] : `${redactados.length} documentos`}` : null,
    avisos.length > 0 ? "avisó al contratista" : null,
    escalados.length > 0 ? "escaló a la constructora" : null,
    ...propuestas.map(({ accion }) => `propuso ${PROPUESTO[accion]}`),
    de("resumir_semana").length > 0 ? "escribió el resumen de la semana" : null,
  ].filter(Boolean);

  const frase = (partes: (string | null)[]) => {
    const junta = partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}` : (partes[0] ?? "");
    return junta ? `${junta.charAt(0).toUpperCase()}${junta.slice(1)}.` : "";
  };
  const todo = [frase(primera), frase(segunda)].filter(Boolean).join(" ");
  return todo || `Revisó${deQuien || " la obra"} y no tuvo nada que registrar.`;
}

function resumenDePersona(fila: Fila, trabajador: string | null): string {
  const entrada = objeto(fila.entrada);
  const de = trabajador ? ` de ${trabajador}` : "";
  const motivo = texto(entrada.motivo);
  switch (fila.accion) {
    case "subir_documentos":
      return `Subió ${cuantos(lista(entrada.documentos).length, "documento", "documentos")}${de}.`;
    case "aprobar_ingreso":
      return `Aprobó el ingreso${de}.`;
    case "rechazar_ingreso":
      return `Rechazó el ingreso${de}.${motivo ? ` «${motivo}»` : ""}`;
    case "corregir_veredicto": {
      const anterior = texto(entrada.estadoAnterior);
      const nuevo = texto(entrada.estadoNuevo);
      const cambio =
        nuevo && nuevo in NOMBRE_DE_VEREDICTO
          ? `${anterior && anterior in NOMBRE_DE_VEREDICTO ? `, de ${nombreDeVeredicto(anterior)}` : ""} a ${nombreDeVeredicto(nuevo)}`
          : "";
      return `Corrigió el veredicto${de}${cambio}.${motivo ? ` «${motivo}»` : ""}`;
    }
    case "retirar_criterio":
      return `Retiró un criterio de la obra: el agente deja de aplicarlo.${motivo ? ` «${motivo}»` : ""}`;
    case "reintentar_evento":
      return "Le pidió al agente intentar de nuevo un trabajo que no pudo terminar.";
    case "reintentar_revision":
      return `Le pidió al agente revisar de nuevo${trabajador ? ` a ${trabajador}` : ""}.`;
    case "agregar_contratista":
      return `Sumó a la obra al contratista${texto(entrada.contratista) ? ` ${texto(entrada.contratista)}` : ""}.`;
    case "subir_contrato_marco":
      return "Subió el contrato marco.";
    case "confirmar_reglas":
      return `Confirmó las reglas del contrato marco, por ${entrada.parte === "contratista" ? "el contratista" : "la constructora"}.`;
    case "objetar_reglas":
      return `Objetó una regla del contrato marco${texto(entrada.comentario) ? `: «${texto(entrada.comentario)}»` : "."}`;
    case "retirar_ingreso":
      return `Le retiró el ingreso${trabajador ? ` a ${trabajador}` : ""}.${motivo ? ` «${motivo}»` : ""}`;
    case "responder_reclamo":
      return `Le respondió${trabajador ? ` a ${trabajador}` : " a un trabajador"} su reclamo${elDia(entrada.fecha)}.`;
    case "renovar_enlace":
      return `Le creó un enlace personal nuevo${trabajador ? ` a ${trabajador}` : ""}: el anterior dejó de servir.`;
    case "invitar_trabajador":
      return `Invitó por enlace${trabajador ? ` a ${trabajador}` : " a un trabajador"}.`;
    case "aceptar_solicitud":
      return `Aceptó la solicitud${de}.`;
    case "rechazar_solicitud":
      return `No siguió con la solicitud${de}.`;
    case "completar_borrador":
      return `Completó el borrador que redactó el agente${trabajador ? ` para ${trabajador}` : ""}.`;
    case "subir_carpeta":
      return `Subió una carpeta con ${typeof entrada.archivos === "number" ? entrada.archivos : "varios"} archivos para que el agente los ordene.`;
    case "confirmar_carpeta":
      return "Confirmó cómo el agente ordenó una carpeta.";
    case "mover_archivo":
      return `Corrigió de quién es un archivo de una carpeta${de}.`;
    case "aceptar_trabajador_nuevo":
      return `Aceptó crear a un trabajador que el agente encontró en una carpeta${de}.`;
    case "aprobar_liberacion":
      return `Aprobó liberar una retención del estado de pago${de}.`;
    case "rechazar_liberacion":
      return `Rechazó liberar una retención del estado de pago${de}.`;
    case "observar_caso":
      return `Dejó una observación para el contratista en un caso${de}.`;
    case "pedir_desvinculacion":
      return `Pidió revisar una desvinculación antes de firmar nada${de}.`;
    case "pedir_parte":
      return "Pidió el parte de la mañana.";
    case "adelantar_un_dia":
      return "Adelantó un día en los casos abiertos. Demostración: los plazos se simulan.";
    case "pedir_resumen_semanal":
      return "Pidió el resumen de la semana del agente.";
    case "aprobar_caso":
      return `Aprobó lo que el agente proponía en un caso${de}.`;
    case "rechazar_caso":
      return `Rechazó lo que el agente proponía en un caso${de}${typeof entrada.motivo === "string" ? `: «${entrada.motivo}»` : ""}.`;
    case "enviar_a_firma":
      return `Aprobó enviar a firma un documento${de}. Firma simulada.`;
    case "cerrar_ficha_del_dia":
      return `Cerró la ficha${elDia(entrada.fecha)}: ${cuantos(lista(entrada.vinieron).length, "persona", "personas")}.`;
    case "corregir_ficha_del_dia":
      return `Corrigió la ficha${elDia(entrada.fecha)}.${motivo ? ` «${motivo}»` : ""}`;
    case "subir_asistencia":
      return `Subió la asistencia${elDia(entrada.fecha)}.`;
    case "quitar_asistencia":
      return `Quitó una hoja de asistencia${elDia(entrada.fecha)} que no servía.`;
    case "conectar_asistencia":
      return "Conectó el sistema de asistencia de la obra.";
    case "desconectar_asistencia":
      return "Desconectó el sistema de asistencia de la obra.";
    case "recibir_marcas":
      return `Llegaron ${cuantos(Number(entrada.marcas) || 0, "marca", "marcas")}${elDia(entrada.fecha)} desde el sistema de asistencia.`;
    case "subir_cierre_de_mes":
      return `Subió ${cuantos(lista(entrada.documentos).length, "planilla", "planillas")} del cierre de mes.`;
    case "aprobar_sancion": {
      const [aplicado, propuesto] = [entrada.monto, entrada.montoPropuesto];
      const cambio =
        typeof aplicado === "number" && typeof propuesto === "number"
          ? ` Aplicó $${aplicado.toLocaleString("es-CL")} en vez de los $${propuesto.toLocaleString("es-CL")} que calculó el agente.`
          : "";
      return `Aprobó una sanción propuesta por el agente.${cambio}${motivo ? ` «${motivo}»` : ""}`;
    }
    case "rechazar_sancion":
      return `Rechazó una sanción propuesta por el agente.${motivo ? ` «${motivo}»` : ""}`;
    case "reclamar_dia_faltante":
      return `Dijo que trabajó el ${elDia(entrada.fecha).replace(" del ", "") || "día que indica"} y que ese día no aparece.`;
    case "crear_obra":
      return `Creó la obra${texto(entrada.obra) ? ` «${texto(entrada.obra)}»` : ""}.`;
    case "descargar_cierre":
      return `Descargó el cierre de ${texto(entrada.periodo) ?? "un mes"}.`;
    case "descargar_respaldo":
      return `Descargó el respaldo del legajo${de}.`;
    case "descargar_bitacora":
      return "Descargó la bitácora de la obra.";
    case "descargar_informe":
      return "Descargó el informe de documentos de la obra.";
    case "elegir_alternativa_de_meta":
      return "Eligió otra forma de cumplir la meta.";
    // Lo que hace el trabajador desde su carpeta.
    case "aceptar_consentimiento":
      return entrada.tipo === "firma_electronica" ? "Aceptó firmar desde el teléfono." : "Leyó y aceptó cómo se usan sus datos.";
    case "enviar_solicitud":
      return "Envió sus datos para la solicitud.";
    case "guardar_datos_de_contratacion":
      return "Entregó sus datos para el contrato.";
    case "firmar_documento":
      return "Firmó un documento. Firma simulada.";
    case "objetar_documento":
      return "Dijo que no está de acuerdo con un documento y no lo firmó.";
    case "confirmar_dia":
      return `Confirmó su día${elDia(entrada.fecha)}.`;
    case "reclamar_dia":
      return `Dijo que su día${elDia(entrada.fecha)} no calza.`;
    default:
      return `${legible(fila.accion)}${de}.`;
  }
}

const elDia = (fecha: unknown) =>
  typeof fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? ` del ${fechaCorta(new Date(`${fecha}T00:00:00Z`))}` : "";

/** Los últimos hechos de la bitácora que alcanza a ver quien mira, del más nuevo al más viejo. */
export async function cargarActividad(ver: Alcance, tope = 400, asignacionId?: string): Promise<Hecho[]> {
  const filas = await db.bitacora.findMany({
    where: asignacionId ? { AND: [ver.bitacora, { asignacionId }] } : ver.bitacora,
    orderBy: { creadaEn: "desc" },
    take: tope,
    include: {
      usuario: { select: { nombre: true } },
      trabajador: { select: { nombre: true } },
      asignacion: { select: { id: true, trabajador: { select: { nombre: true } } } },
      contratoMarco: { select: { contratista: { select: { razonSocial: true } } } },
    },
  });

  const hechos: Hecho[] = [];
  const vueltas = new Map<string, typeof filas>();
  for (const fila of filas) {
    if (fila.actor === "agente") {
      // Sin evento no se sabe de qué vuelta es: cuenta como una vuelta propia.
      const clave = fila.eventoId ?? fila.id;
      vueltas.set(clave, [...(vueltas.get(clave) ?? []), fila]);
      continue;
    }
    const trabajador = fila.asignacion?.trabajador.nombre ?? null;
    hechos.push({
      clave: fila.id,
      cuando: fila.creadaEn,
      delAgente: false,
      autor:
        fila.usuario?.nombre ??
        fila.trabajador?.nombre ??
        (fila.accion === "recibir_marcas" ? "El sistema de asistencia" : "Una persona"),
      resumen: resumenDePersona(fila, fila.actor === "trabajador" ? null : trabajador),
      asignacionId: fila.asignacion?.id ?? null,
      trabajador,
      pasos: [],
    });
  }
  for (const [clave, vuelta] of vueltas) {
    const enOrden = vuelta.toReversed();
    const conTrabajador = enOrden.find((fila) => fila.asignacion);
    const trabajador = conTrabajador?.asignacion?.trabajador.nombre ?? null;
    const contratista = enOrden.find((fila) => fila.contratoMarco)?.contratoMarco?.contratista.razonSocial ?? null;
    hechos.push({
      clave,
      cuando: enOrden.at(-1)!.creadaEn,
      delAgente: true,
      autor: "El agente",
      resumen: resumenDelAgente(enOrden, trabajador, contratista),
      asignacionId: conTrabajador?.asignacion?.id ?? null,
      trabajador,
      pasos: enOrden.map((fila) => ({ cuando: fila.creadaEn, ...pasoDe(fila) })),
    });
  }
  return hechos.sort((a, b) => b.cuando.getTime() - a.cuando.getTime());
}

/** Lo último que hizo el agente, arriba de la lista: se ve que trabaja aunque nadie le hable. */
export function UltimoDelAgente({ hechos, className }: { hechos: Hecho[]; className?: string }) {
  const suyos = hechos.filter((hecho) => hecho.delAgente).slice(0, 3);
  return (
    <section aria-labelledby="ultimo-del-agente" className={className}>
      <div className="@container rounded-bloque border border-borde bg-superficie px-5 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="ultimo-del-agente" className="flex items-center gap-2 text-15 font-medium">
            <Marca className="size-4 self-center text-primario" />
            Lo último que hizo el agente
          </h2>
          <Link href="/agente" className={`${enlace} inline-block py-1.5 text-13`}>
            Ver todo lo que hizo
          </Link>
        </div>
        {suyos.length === 0 ? (
          <p className="mt-1.5 max-w-[72ch] text-15 text-texto-suave">
            Todavía no revisa nada en esta obra. Nadie tiene que pedírselo: empieza solo cuando llega un documento.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {suyos.map((hecho) => (
              <li key={hecho.clave} className="grid gap-x-4 text-15 @2xl:grid-cols-[6.5rem_minmax(0,1fr)]">
                <span className="text-13 leading-[1.7] text-texto-tenue tabular-nums">{momentoCorto(hecho.cuando)}</span>
                <span className="max-w-[80ch]">
                  {hecho.resumen}{" "}
                  {hecho.asignacionId && (
                    <Link href={`/legajo/${hecho.asignacionId}`} className={`${enlace} whitespace-nowrap`}>
                      Ver el legajo
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
