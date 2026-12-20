import { pesos } from "@/lib/reglas";

type Entrada = {
  mes: string;
  contratista: string;
  /** Los papeles obligatorios del mes que el contratista no ha entregado. */
  faltan: string[];
  personas: number;
  /** Personas con días trabajados que no aparecen cotizados. */
  sinCotizar: number;
  enRevision: boolean;
  vencido: boolean;
  limite: string;
  retenciones: { estado: "pendiente" | "aprobada" | "rechazada"; monto: number | null; decididaPor: string | null }[];
};

export type EstadoDePago = {
  tono: "mal" | "bien" | "espera";
  titulo: string;
  porque: string[];
  retiene: string;
  libera: string | null;
};

/** «el certificado F30-1», «la planilla de cotizaciones»: el papel con su artículo. */
export const elPapel = (papel: string) => (papel === "Certificado F30-1" ? "el certificado F30-1" : `la ${papel.toLowerCase()}`);

const enLista = (cosas: string[]) =>
  cosas.length <= 1 ? (cosas[0] ?? "") : `${cosas.slice(0, -1).join(", ")} y ${cosas.at(-1)}`;
const suma = (montos: (number | null)[]) => montos.reduce<number>((total, monto) => total + (monto ?? 0), 0);

/**
 * Lo que la constructora necesita saber antes de pagar: si el estado de pago del mes se puede
 * cursar, por qué no, cuánto queda retenido y qué tiene que pasar para liberarlo.
 */
export function estadoDePago(e: Entrada): EstadoDePago {
  const aprobadas = e.retenciones.filter(({ estado }) => estado === "aprobada");
  const propuestas = e.retenciones.filter(({ estado }) => estado === "pendiente");
  const retiene =
    aprobadas.length > 0
      ? `Se retienen ${pesos(suma(aprobadas.map(({ monto }) => monto)))}${
          aprobadas[0].decididaPor ? `, aprobado por ${aprobadas[0].decididaPor}` : ""
        }.${propuestas.length > 0 ? ` Además propongo retener ${pesos(suma(propuestas.map(({ monto }) => monto)))}.` : ""}`
      : propuestas.length > 0
        ? `Propongo retener ${pesos(suma(propuestas.map(({ monto }) => monto)))}. No se retiene nada hasta que lo apruebe el administrador de obra.`
        : "Todavía no hay una retención propuesta para este mes.";

  if (e.enRevision) {
    return {
      tono: "espera",
      titulo: `Estoy revisando los papeles de ${e.mes}`,
      porque: ["Llegaron papeles nuevos y los estoy cruzando con la asistencia. En unos minutos digo si se puede cursar."],
      retiene,
      libera: null,
    };
  }

  const porque = [
    ...e.faltan.map((papel) => `Falta ${elPapel(papel)}.`),
    ...(e.sinCotizar > 0
      ? [
          e.sinCotizar === 1
            ? "1 persona tiene días trabajados que no aparecen cotizados."
            : `${e.sinCotizar} personas tienen días trabajados que no aparecen cotizados.`,
        ]
      : []),
  ];

  if (porque.length === 0) {
    return {
      tono: "bien",
      titulo: `El estado de pago de ${e.mes} se puede cursar`,
      porque: [
        e.personas === 0
          ? `${e.contratista} entregó el certificado F30-1 y la planilla de cotizaciones. Nadie registra asistencia en ${e.mes}.`
          : `${e.contratista} entregó el certificado F30-1 y la planilla de cotizaciones, y los días trabajados de ${
              e.personas === 1 ? "la persona" : `las ${e.personas} personas`
            } aparecen cotizados.`,
      ],
      retiene: aprobadas.length > 0 ? retiene : "No hay nada retenido.",
      libera: null,
    };
  }

  const queEntregar = [
    ...e.faltan.map(elPapel),
    ...(e.sinCotizar > 0 ? ["las cotizaciones de los días que faltan"] : []),
  ];
  return {
    tono: "mal",
    titulo: e.vencido
      ? `El estado de pago de ${e.mes} no se puede cursar`
      : `El estado de pago de ${e.mes} todavía no se puede cursar`,
    porque: e.vencido ? porque : [...porque, `El plazo para entregar los papeles vence el ${e.limite}.`],
    retiene,
    libera: `Se puede cursar cuando ${e.contratista} entregue ${enLista(queEntregar)}. Ahí vuelvo a cruzar el mes y, si todo calza, propongo liberar lo retenido; lo decide una persona.`,
  };
}
