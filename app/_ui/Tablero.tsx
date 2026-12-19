import Link from "next/link";
import type { EstadoDelDiaPorContrato } from "@/lib/dia";
import type { Rol } from "@/prisma/generated/enums";
import { Barra, Leyenda } from "./Barra";
import { CONSECUENCIA, ORDEN, type Consecuencia } from "./consecuencia";
import { boton, cx } from "./estilos";
import { cuantos, nombreDeRegla } from "./formato";
import { contarPor, type Persona } from "./Gente";
import { Aviso, enumerar } from "./Pagina";

/** Cuántos pueden entrar hoy, de cuántos, y cómo se reparte el resto. */
export function Entrada({ gente, deQuien, className }: { gente: Persona[]; deQuien: string; className?: string }) {
  const cuenta = contarPor(gente);
  return (
    <section aria-labelledby="entrada" className={className}>
      <h2 id="entrada" className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-34 font-medium tabular-nums">
          {cuenta("en_obra")} de {gente.length}
        </span>
        <span className="text-19 text-texto-suave">
          {deQuien} {cuenta("en_obra") === 1 ? "puede" : "pueden"} entrar hoy
        </span>
      </h2>
      <Barra cuenta={cuenta} className="mt-4 h-3.5" />
      <Leyenda cuenta={cuenta} className="mt-2" />
    </section>
  );
}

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
        detalle: "Declara quién vino y en qué faena trabajó. Con eso el agente cruza la asistencia con los contratos.",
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
function alertasDe(gente: Persona[], contratos: Contrato[], dia: EstadoDelDiaPorContrato[], sanciones: number, rol: Rol): Alerta[] {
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
        detalle: `${reglas ? `Falla: ${reglas}. ` : ""}${esContratista ? "Te toca corregirlo: el arreglo ya viene preparado." : "Le toca corregirlo al contratista."}`,
        accion: { nombre: esContratista ? "Ver el arreglo" : "Ver qué falla", href: destino },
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
        titulo: `${nombres} ${una ? "tiene" : "tienen"} todo en regla para entrar.`,
        detalle: sigue(rol, !una).replace(/^Tienen? todo en regla\. /, ""),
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

  for (const contrato of contratos.filter(({ documentos }) => documentos.length === 0)) {
    alertas.push({
      clave: `marco-${contrato.id}`,
      punto: "bg-ojo",
      titulo: esContratista
        ? `Falta el contrato marco de ${contrato.obra.nombre}.`
        : `Falta el contrato marco con ${contrato.contratista.razonSocial}.`,
      detalle: "Sin él, el agente no tiene reglas contra las que revisar a los trabajadores.",
      accion:
        rol === "administrador_obra"
          ? { nombre: "Subir contrato marco", href: `/administrador/contrato-marco/${contrato.id}`, principal: sanciones === 0 }
          : undefined,
    });
  }
  return alertas;
}

export function Alertas({
  gente,
  contratos,
  dia,
  sanciones = 0,
  rol,
  className,
}: {
  gente: Persona[];
  contratos: Contrato[];
  dia: EstadoDelDiaPorContrato[];
  /** Cuántas sanciones propuestas siguen sin decidir. */
  sanciones?: number;
  rol: Rol;
  className?: string;
}) {
  const alertas = alertasDe(gente, contratos, dia, sanciones, rol);
  return (
    <section aria-labelledby="alertas" className={className}>
      <h2 id="alertas" className="flex items-baseline gap-2.5 text-19 font-medium">
        Necesita atención
        {alertas.length > 0 && <span className="text-15 font-normal text-texto-tenue tabular-nums">{alertas.length}</span>}
      </h2>
      {alertas.length === 0 ? (
        <Aviso tono="bien" className="mt-3">
          Nada espera a nadie hoy. Cuando llegue un documento, el agente lo revisa solo y lo que haga falta aparece aquí.
        </Aviso>
      ) : (
        <ul className="mt-1">
          {alertas.map((alerta) => (
            <li key={alerta.clave} className="flex flex-wrap items-start gap-x-5 gap-y-2.5 border-b border-borde py-4 last:border-b-0">
              <span aria-hidden className={cx("mt-[0.55em] size-2 shrink-0 rounded-full", alerta.punto)} />
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-medium text-pretty">{alerta.titulo}</p>
                <p className="mt-0.5 text-15 text-texto-suave">{alerta.detalle}</p>
              </div>
              {alerta.accion && (
                <Link href={alerta.accion.href} className={cx(boton(alerta.accion.principal ? "principal" : "secundario"), "ml-7 @md:ml-0")}>
                  {alerta.accion.nombre}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
