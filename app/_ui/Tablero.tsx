import type { EstadoDelDiaPorContrato } from "@/lib/dia";
import type { Rol } from "@/prisma/generated/enums";
import { CONSECUENCIA, ORDEN, type Consecuencia } from "./consecuencia";
import { cuantos, nombreDeRegla } from "./formato";
import type { Persona } from "./Gente";
import { enumerar } from "./Pagina";

type Alerta = {
  clave: string;
  punto: string;
  titulo: string;
  detalle: string;
  accion?: { nombre: string; href: string; principal?: boolean };
};

/** Las reglas que más se repiten en un grupo: «lugar de trabajo (2), sueldo (1)». */
function reglasDe(personas: Persona[]): string {
  const veces = new Map<string, number>();
  for (const persona of personas) {
    for (const regla of new Set(persona.hallazgos.map(({ regla }) => regla))) veces.set(regla, (veces.get(regla) ?? 0) + 1);
  }
  const nombres = [...veces]
    .sort((a, b) => b[1] - a[1])
    .map(([regla, cuantas]) => `${nombreDeRegla(regla).toLowerCase()} (${cuantas})`);
  return enumerar(nombres, 4);
}

// De estos grupos alguien tiene que ocuparse; los que ya entraron o fueron rechazados, no.
const CON_ALERTA: Consecuencia[] = ["no_entra", "falta", "por_aprobar", "sin_documentos", "en_revision"];

type Contrato = {
  id: string;
  documentos: unknown[];
  obra: { nombre: string };
  contratista: { razonSocial: string };
};

/** Lo que falta del día de hoy: la ficha que cierra el contratista y la asistencia que sube la constructora. */
function alertasDelDia(dia: EstadoDelDiaPorContrato[], rol: Rol): Alerta[] {
  const esperados = dia.filter(({ seEspera }) => seEspera);
  const sinFicha = esperados.filter(({ fichaCerradaEn }) => !fichaCerradaEn);
  const sinAsistencia = esperados.filter(({ asistenciaSubida }) => !asistenciaSubida);
  const alertas: Alerta[] = [];

  if (rol === "contratista") {
    for (const { contratoMarcoId, obra } of sinFicha) {
      alertas.push({
        clave: `ficha-${contratoMarcoId}`,
        punto: "bg-ojo",
        titulo: `Todavía no cierras la ficha de hoy en ${obra}.`,
        detalle: "Marca quién vino. Con eso el agente cruza la asistencia con los contratos.",
        accion: { nombre: "Cerrar la ficha", href: "/contratista/ficha", principal: true },
      });
    }
    return alertas;
  }

  if (sinAsistencia.length > 0) {
    alertas.push({
      clave: "asistencia",
      punto: "bg-ojo",
      titulo: `Falta la asistencia de hoy de ${enumerar(sinAsistencia.map(({ contratista }) => contratista))}.`,
      detalle:
        rol === "administrativo_obra"
          ? "Sube la foto del libro o el archivo del día. El agente la cruza con la ficha y los contratos."
          : "La sube el administrativo de obra. Sin ella, el agente no puede cruzar quién entró.",
      accion: {
        nombre: rol === "administrativo_obra" ? "Subir asistencia" : "Ver el día",
        href: "/asistencia",
        principal: rol === "administrativo_obra",
      },
    });
  }
  if (sinFicha.length > 0) {
    const uno = sinFicha.length === 1;
    alertas.push({
      clave: "ficha",
      punto: "bg-ojo",
      titulo: `${enumerar(sinFicha.map(({ contratista }) => contratista))} todavía no ${uno ? "cierra" : "cierran"} la ficha de hoy.`,
      detalle: "Es lo que el contratista declara: quién vino y en qué faena. El agente se lo recuerda si no llega.",
      accion: { nombre: "Ver el día", href: "/asistencia" },
    });
  }
  return alertas;
}

/** Lo que hoy necesita a alguien, en el orden en que le importa a quien mira. */
export function alertasDe(gente: Persona[], contratos: Contrato[], dia: EstadoDelDiaPorContrato[], sanciones: number, rol: Rol): Alerta[] {
  const esContratista = rol === "contratista";
  const alertas: Alerta[] = [];
  if (sanciones > 0 && !esContratista) {
    alertas.push({
      clave: "sanciones",
      punto: "bg-mal",
      titulo:
        rol === "administrador_obra"
          ? `${cuantos(sanciones, "sanción propuesta espera", "sanciones propuestas esperan")} tu decisión.`
          : `Hay ${cuantos(sanciones, "sanción propuesta", "sanciones propuestas")} sin decidir.`,
      detalle: `El agente ${sanciones === 1 ? "la propuso" : "las propuso"} con su fundamento. ${
        rol === "administrador_obra" ? "Nada se aplica hasta que decidas." : "La decide el administrador de obra."
      }`,
      accion: { nombre: rol === "administrador_obra" ? "Decidir" : "Ver", href: "/propuestas", principal: rol === "administrador_obra" },
    });
  }
  alertas.push(...alertasDelDia(dia, rol));

  for (const consecuencia of ORDEN[rol].filter((una) => CON_ALERTA.includes(una))) {
    const personas = gente.filter((persona) => persona.consecuencia === consecuencia);
    if (personas.length === 0) continue;
    const una = personas.length === 1;
    const nombres = enumerar(personas.map(({ trabajador }) => trabajador.nombre));
    const { punto, sigue } = CONSECUENCIA[consecuencia];
    const destino = una ? `/legajo/${personas[0]!.id}` : `/trabajadores?ver=${consecuencia}`;
    const reglas = reglasDe(personas);
    const base = { clave: consecuencia, punto };

    if (consecuencia === "no_entra") {
      alertas.push({
        ...base,
        titulo: `${nombres} no ${una ? "puede" : "pueden"} entrar.`,
        detalle: `${reglas ? `Falla: ${reglas}. ` : ""}${esContratista ? "Te toca corregirlo." : "Le toca corregirlo al contratista."}`,
        accion: { nombre: esContratista ? "Ver qué corregir" : "Ver qué falla", href: destino },
      });
    } else if (consecuencia === "falta") {
      alertas.push({
        ...base,
        titulo: `A ${nombres} ${una ? "le" : "les"} falta algo para entrar.`,
        detalle: `${reglas ? `Falta: ${reglas}. ` : ""}${sigue(rol, !una)}`,
        accion: { nombre: "Ver qué falta", href: destino },
      });
    } else if (consecuencia === "por_aprobar") {
      alertas.push({
        ...base,
        titulo: `${nombres} ${una ? "tiene" : "tienen"} sus documentos revisados y sin observaciones.`,
        detalle: sigue(rol, !una).replace(/^Tienen? sus documentos revisados y sin observaciones\. /, ""),
        accion: {
          nombre: rol === "administrativo_obra" ? "Revisar y aprobar" : "Ver",
          href: destino,
          principal: rol === "administrativo_obra",
        },
      });
    } else if (consecuencia === "sin_documentos") {
      alertas.push({
        ...base,
        titulo: `${nombres} no ${una ? "tiene" : "tienen"} documentos cargados.`,
        detalle: esContratista
          ? "Sin su contrato y sus papeles, el agente no tiene qué revisar."
          : "El contratista todavía no carga su contrato ni sus papeles.",
        accion: esContratista
          ? { nombre: "Cargar documentos", href: una ? `/contratista/cargar?asignacion=${personas[0]!.id}` : destino }
          : { nombre: "Ver", href: destino },
      });
    } else {
      alertas.push({
        ...base,
        titulo: `El agente está leyendo los documentos de ${nombres}.`,
        detalle: "No hay que hacer nada: el resultado aparece aquí cuando termine.",
      });
    }
  }

  const sinMarco = contratos.filter(({ documentos }) => documentos.length === 0);
  if (sinMarco.length > 1 && !esContratista) {
    const cuales = sinMarco.map(({ contratista, obra }) => `${contratista.razonSocial} en ${obra.nombre}`);
    alertas.push({
      clave: "marcos",
      punto: "bg-ojo",
      titulo: `Faltan ${sinMarco.length} contratos marco.`,
      detalle: `${enumerar(cuales, cuales.length)}. Sin ellos, el agente no tiene reglas contra las que revisar a los trabajadores.`,
      accion: rol === "administrador_obra" ? { nombre: "Subir contratos", href: "/administrador/obra", principal: sanciones === 0 } : undefined,
    });
    return alertas;
  }
  for (const contrato of sinMarco) {
    alertas.push({
      clave: `marco-${contrato.id}`,
      punto: "bg-ojo",
      titulo: esContratista
        ? `Falta el contrato marco de ${contrato.obra.nombre}.`
        : `Falta el contrato marco con ${contrato.contratista.razonSocial} en ${contrato.obra.nombre}.`,
      detalle: "Sin él, el agente no tiene reglas contra las que revisar a los trabajadores.",
      accion:
        rol === "administrador_obra"
          ? { nombre: "Subir contrato marco", href: `/administrador/contrato-marco/${contrato.id}`, principal: sanciones === 0 }
          : undefined,
    });
  }
  return alertas;
}
