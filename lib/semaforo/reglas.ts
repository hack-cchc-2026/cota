// Las reglas del semáforo por contratista. Están aquí, como datos, para corregirlas sin tocar el
// cálculo. Todas están POR CONFIRMAR con el abogado: hasta entonces la pantalla las presenta como
// criterio de la plataforma, no como una conclusión legal.

export type Color = "verde" | "amarillo" | "rojo";

/** Lo que se mide de un contratista en una obra. Todo sale de datos que ya existen. */
export type Medidas = {
  /** Trabajadores con la asignación vigente (sin contar los rechazados). */
  trabajadores: number;
  /** Con veredicto apto. */
  enRegla: number;
  /** Con veredicto no apto: no pueden entrar. */
  noAptos: number;
  /** Con veredicto observado: les falta algo. */
  observados: number;
  /** Sin veredicto todavía: el agente no ha revisado sus papeles. */
  sinRevisar: number;
  /** Contratos de trabajo, exámenes o permisos ya vencidos de trabajadores con ingreso aprobado. */
  vencidos: number;
  /** Lo mismo, pero que vence en los próximos `DIAS_POR_VENCER` días. */
  porVencer: number;
  /** El mes que se cierra ahora (AAAA-MM) y si ya trabajó alguien en él. */
  cierre: {
    periodo: string;
    exigible: boolean;
    /** Papeles obligatorios que faltan: «Certificado F30-1», «Planilla de cotizaciones». */
    faltan: string[];
    /** Si ya pasó el día límite para entregarlos. */
    plazoVencido: boolean;
    /** Trabajadores con días trabajados que no se cotizaron. */
    diasSinCotizar: number;
  };
  /** Casos del agente que esperan a alguien, y los que ya se escalaron. */
  casosEsperando: number;
  casosEscalados: number;
  /** Retenciones aprobadas que siguen retenidas, y su monto en pesos. */
  retenciones: number;
  montoRetenido: number;
};

export const DIAS_POR_VENCER = 7;

/** Adónde lleva cada motivo: lo que hay que abrir para resolverlo. */
export type Destino = "cierre" | "vencimientos" | "casos" | "trabajadores";

/** El nombre fijo de cada motivo, para que una pantalla sepa qué detalle mostrarle. */
export type ClaveDeMotivo =
  | "retenciones"
  | "papeles_vencidos_del_mes"
  | "dias_sin_cotizar"
  | "vencidos"
  | "casos_escalados"
  | "papeles_del_mes"
  | "por_vencer"
  | "no_en_regla"
  | "sin_revisar"
  | "casos_esperando";

export type Regla = {
  clave: ClaveDeMotivo;
  color: Exclude<Color, "verde">;
  destino: Destino;
  /** La regla aplica si devuelve una frase; si no aplica, null. */
  motivo: (m: Medidas) => string | null;
  /** El fundamento, en una línea, para que el abogado lo revise. */
  fundamento: string;
  /** Lo que se le aconseja a la constructora, después del motivo. El contratista no lo lee. */
  consejo?: string;
  porConfirmar: true;
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const pesos = (n: number) => `$${n.toLocaleString("es-CL")}`;
const enLista = (cosas: string[]) =>
  cosas.length <= 1 ? (cosas[0] ?? "") : `${cosas.slice(0, -1).join(", ")} y ${cosas.at(-1)}`;

/** En orden de gravedad: el primer motivo rojo, o si no el primer amarillo, es el que se muestra. */
export const REGLAS: Regla[] = [
  {
    clave: "retenciones",
    color: "rojo",
    destino: "cierre",
    motivo: ({ retenciones, montoRetenido }) =>
      retenciones > 0 ? `Tiene ${plural(retenciones, "retención vigente", "retenciones vigentes")} por ${pesos(montoRetenido)}.` : null,
    consejo: "Paga lo retenido a los trabajadores o a la AFP, con comprobante.",
    fundamento:
      "Quien retiene está obligado a pagar con lo retenido al trabajador o a la institución previsional (Código del Trabajo art. 183-C inc. 3). Retener y guardar la plata no protege a la constructora.",
    porConfirmar: true,
  },
  {
    clave: "papeles_vencidos_del_mes",
    color: "rojo",
    destino: "cierre",
    motivo: ({ cierre }) =>
      cierre.exigible && cierre.plazoVencido && cierre.faltan.length > 0
        ? `No entregó ${enLista(cierre.faltan)} del mes, y el plazo ya venció.`
        : null,
    consejo: "No pagues el estado de pago hasta que lo entregue.",
    fundamento:
      "El contratista no acreditó a tiempo el cumplimiento. El contrato marco permite no tramitar el pago sin el F30-1 (cláusula quinta n.º 2), y la ley permite retener (art. 183-C inc. 3; Decreto 319 art. 23). Si paga sin retener, responde por todo junto con el contratista (art. 183-B); si retiene y paga a los trabajadores, solo si él no paga (art. 183-D).",
    porConfirmar: true,
  },
  {
    clave: "dias_sin_cotizar",
    color: "rojo",
    destino: "cierre",
    motivo: ({ cierre }) =>
      cierre.diasSinCotizar > 0
        ? `${plural(cierre.diasSinCotizar, "trabajador tiene", "trabajadores tienen")} días trabajados sin cotizar.`
        : null,
    consejo: "Retén lo que se debe y págalo a la AFP.",
    fundamento:
      "Días trabajados sin cotizar: deuda previsional por la que responde la constructora (art. 183-B). Habilita retener solo ese monto (art. 183-C inc. 3).",
    porConfirmar: true,
  },
  {
    clave: "vencidos",
    color: "rojo",
    destino: "vencimientos",
    motivo: ({ vencidos }) =>
      vencidos > 0 ? `${plural(vencidos, "contrato o papel vencido", "contratos o papeles vencidos")} de gente que puede entrar.` : null,
    fundamento:
      "Si alguien sigue trabajando con el contrato a plazo vencido, el contrato pasa a ser indefinido (art. 159 n.º 4). Con un examen o permiso vencido, la constructora falla en su deber directo de proteger a todos los trabajadores de la obra (art. 183-E).",
    porConfirmar: true,
  },
  {
    clave: "casos_escalados",
    color: "rojo",
    destino: "casos",
    motivo: ({ casosEscalados }) =>
      casosEscalados > 0 ? `${plural(casosEscalados, "caso escalado", "casos escalados")}: no respondió a tiempo.` : null,
    fundamento: "El agente ya recordó y no hubo respuesta: necesita una decisión de la constructora.",
    porConfirmar: true,
  },
  {
    clave: "papeles_del_mes",
    color: "amarillo",
    destino: "cierre",
    motivo: ({ cierre }) =>
      cierre.exigible && !cierre.plazoVencido && cierre.faltan.length > 0
        ? `Falta ${enLista(cierre.faltan)} del mes; todavía está en plazo.`
        : null,
    fundamento: "El papel falta, pero el plazo de entrega no ha vencido.",
    porConfirmar: true,
  },
  {
    clave: "por_vencer",
    color: "amarillo",
    destino: "vencimientos",
    motivo: ({ porVencer }) =>
      porVencer > 0 ? `${plural(porVencer, "contrato o papel vence", "contratos o papeles vencen")} en los próximos ${DIAS_POR_VENCER} días.` : null,
    fundamento: "Hay tiempo para prorrogar o renovar antes de que venza.",
    porConfirmar: true,
  },
  {
    clave: "no_en_regla",
    color: "amarillo",
    destino: "trabajadores",
    motivo: ({ noAptos, observados }) =>
      noAptos + observados > 0
        ? `${plural(noAptos + observados, "trabajador no está en regla", "trabajadores no están en regla")}: no entran hasta corregirlo.`
        : null,
    fundamento: "Mientras no tengan el ingreso aprobado no trabajan en la obra, así que el riesgo es de plazo, no legal.",
    porConfirmar: true,
  },
  {
    clave: "sin_revisar",
    color: "amarillo",
    destino: "trabajadores",
    motivo: ({ sinRevisar }) =>
      sinRevisar > 0 ? `${plural(sinRevisar, "trabajador sin revisar", "trabajadores sin revisar")}: faltan sus papeles.` : null,
    fundamento: "Sin papeles revisados no se sabe si está en regla; no entra hasta tenerlos.",
    porConfirmar: true,
  },
  {
    clave: "casos_esperando",
    color: "amarillo",
    destino: "casos",
    motivo: ({ casosEsperando }) =>
      casosEsperando > 0 ? `${plural(casosEsperando, "caso espera", "casos esperan")} una respuesta.` : null,
    fundamento: "Algo quedó pedido y todavía está dentro del plazo.",
    porConfirmar: true,
  },
];
