import type { db as Base } from "@/lib/db";
import { formatearRut } from "@/lib/reglas";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { FichaTrabajador } from "@/lib/tipos";
import { codigoDeEnlace as enlace } from "@/lib/sesion/firma";

// Lo que necesita el agente para tener casos que llevar desde el primer día. Todo inventado.
//
// 1. Tres pintores de Pinturas Soto, ya dentro de la obra, con contrato a plazo fijo que
//    vence cinco días después de la carga. La faena sigue hasta el 30 de abril de 2027: en
//    el parte de la mañana el agente propone prorrogarlos.
// 2. Hernán Poblete (caso 04) trabajó 11 días en noviembre y no aparece en la planilla de
//    cotizaciones: si el contratista pide desvincularlo, el agente lo advierte antes.

const PINTORES = [
  { id: "vence-1", nombre: "Rosa Elena Muñoz Tapia", rut: "16.842.317-9", domicilio: "Pasaje El Boldo 215, comuna de Puente Alto" },
  { id: "vence-2", nombre: "Matías Andrés Orellana Pino", rut: "17.935.426-8", domicilio: "Calle Las Acacias 1180, comuna de La Granja" },
  { id: "vence-3", nombre: "Daniela Paz Riquelme Castro", rut: "18.214.659-5", domicilio: "Avenida Santa Rosa 8420, comuna de San Ramón" },
] as const;

const PAPELES = [
  ["derecho_a_saber", "Derecho a saber"],
  ["elementos_de_proteccion_personal", "Entrega de elementos de protección personal"],
  ["reglamento_interno", "Entrega del reglamento interno"],
] as const;

const DIAS_PARA_VENCER = 5;
const INICIO = "2026-12-01";
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const momento = (iso: string) => new Date(`${iso}-03:00`);
const sumarDias = (fecha: string, dias: number) =>
  new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
const enPalabras = (fecha: string) => {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return `${dia} de ${MESES[mes! - 1]} de ${anio}`;
};
const rutValido = (rut: string) => {
  const formateado = formatearRut(rut);
  if (!formateado) throw new Error(`RUT inválido en los datos de la demo: ${rut}`);
  return formateado;
};

function contrato(pintor: (typeof PINTORES)[number], termino: string) {
  const funcion = "El Trabajador se desempeñará como pintor, para ejecutar la pintura de muros y cielos interiores.";
  const lugar = "Los servicios se prestarán en la obra Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago.";
  const jornada = "La jornada será de lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas, con una hora de colación.";
  const sueldo = "El Trabajador recibirá un sueldo base mensual de $650.000, que se pagará el último día hábil de cada mes.";
  const duracion = `El contrato comienza el ${enPalabras(INICIO)} y termina el ${enPalabras(termino)}.`;
  const texto = [
    `En Santiago, a 27 de noviembre de 2026, entre Pinturas Soto Limitada, RUT 77.153.294-2, representada por don Luis Soto Bravo, en adelante «el Empleador»; y ${pintor.nombre}, cédula de identidad ${pintor.rut}, de nacionalidad chilena, con domicilio en ${pintor.domicilio}, en adelante «el Trabajador», se conviene el siguiente contrato de trabajo a plazo fijo:`,
    `Primero: Función. ${funcion}`,
    `Segundo: Lugar de trabajo. ${lugar}`,
    `Tercero: Jornada. ${jornada}`,
    `Cuarto: Remuneración. ${sueldo}`,
    `Quinto: Duración. ${duracion}`,
    "Firman en dos ejemplares: Luis Soto Bravo, por el Empleador, y el Trabajador.",
  ].join("\n\n");
  const dato = (campo: FichaTrabajador["datos"][number]["campo"], valor: string, cita: string) => {
    if (!texto.includes(cita)) throw new Error(`La cita de «${campo}» no está en el contrato de ${pintor.nombre}.`);
    return { campo, valor, pagina: 1, texto: cita };
  };
  const ficha = FichaTrabajador.parse({
    tipo: "contrato_trabajo",
    titulo: "Contrato de trabajo a plazo fijo",
    datos: [
      dato("empleador_nombre", "Pinturas Soto Limitada", "Pinturas Soto Limitada"),
      dato("empleador_rut", "77.153.294-2", "RUT 77.153.294-2"),
      dato("trabajador_nombre", pintor.nombre, pintor.nombre),
      dato("trabajador_rut", pintor.rut, `cédula de identidad ${pintor.rut}`),
      dato("fecha_documento", "2026-11-27", "a 27 de noviembre de 2026"),
      dato("funcion", "pintor", funcion),
      dato("lugar", "Edificio Torre B, ubicada en Avenida Los Canelos 1450, comuna de La Florida, Santiago", lugar),
      dato("remuneracion", "650000", "sueldo base mensual de $650.000"),
      dato("fecha_inicio", INICIO, `comienza el ${enPalabras(INICIO)}`),
      dato("fecha_termino", termino, `termina el ${enPalabras(termino)}`),
      dato("plazo", `termina el ${enPalabras(termino)}`, duracion),
    ],
    firmas: [
      { quien: "empleador", presente: true, pagina: 1 },
      { quien: "trabajador", presente: true, pagina: 1 },
    ],
    ilegibles: [],
  });
  return { texto, ficha };
}

export async function cargarPorVencer(db: typeof Base, hoy: string = fechaEnChile()) {
  const termino = sumarDias(hoy, DIAS_PARA_VENCER);
  for (const pintor of PINTORES) {
    const asignacionId = `asignacion-${pintor.id}`;
    const { texto, ficha } = contrato(pintor, termino);
    await db.trabajador.create({
      data: { id: pintor.id, contratistaId: "soto", nombre: pintor.nombre, rut: rutValido(pintor.rut), enlace: enlace(pintor.id) },
    });
    await db.asignacion.create({
      data: {
        id: asignacionId,
        trabajadorId: pintor.id,
        contratoMarcoId: "marco-pintura",
        funcion: "pintor",
        sueldo: 650_000,
        jornada: "lunes a jueves de 8:00 a 17:30 horas y viernes de 8:00 a 16:00 horas, con una hora de colación",
        veredicto: "apto",
        veredictoRazon: "El contrato nombra la obra, la función es de pintura, las fechas caben en el contrato marco y están las dos firmas.",
        veredictoEn: momento("2026-11-30T09:00:00"),
        ingreso: "aprobado",
        ingresoDecididoEn: momento("2026-11-30T11:20:00"),
      },
    });
    await db.documento.createMany({
      data: [
        {
          id: `${pintor.id}-documento-1`,
          obraId: "torre-b",
          asignacionId,
          tipo: "contrato_trabajo",
          nombre: "Contrato de trabajo",
          mime: "text/markdown",
          texto,
          lectura: ficha,
          leidoEn: momento("2026-11-30T08:55:00"),
          creadoEn: momento("2026-11-30T08:50:00"),
          subidoPorId: "contratista",
        },
        ...PAPELES.map(([papel, nombre]) => ({
          id: `${pintor.id}-${papel}`,
          obraId: "torre-b",
          asignacionId,
          tipo: "papel_legajo" as const,
          papel,
          nombre,
          creadoEn: momento("2026-11-30T08:50:00"),
          subidoPorId: "contratista",
        })),
      ],
    });
    await db.propuesta.create({
      data: {
        id: `ingreso-${pintor.id}`,
        tipo: "ingreso",
        estado: "aprobada",
        obraId: "torre-b",
        contratoMarcoId: "marco-pintura",
        asignacionId,
        fundamento: "El contrato calza con el contrato marco y el legajo está completo.",
        decididaPorId: "administrativo",
        decididaEn: momento("2026-11-30T11:20:00"),
        creadaEn: momento("2026-11-30T09:00:00"),
      },
    });
    await db.bitacora.create({
      data: {
        obraId: "torre-b",
        actor: "persona",
        usuarioId: "administrativo",
        accion: "aprobar_ingreso",
        contratoMarcoId: "marco-pintura",
        asignacionId,
        creadaEn: momento("2026-11-30T11:20:00"),
      },
    });
  }
}

const DEUDOR = { asignacionId: "asignacion-04", nombre: "Hernán Poblete", periodo: "2026-11", dias: 11 };

export async function cargarCotizacionesPendientes(db: typeof Base) {
  const comun = { obraId: "torre-b", contratoMarcoId: "marco-pintura" };
  const cierre = await db.cierreMes.create({
    data: { asignacionId: DEUDOR.asignacionId, periodo: DEUDOR.periodo, diasTrabajados: DEUDOR.dias, diasCotizados: 0 },
  });
  const planilla = await db.documento.create({
    data: {
      ...comun,
      tipo: "planilla_cotizaciones",
      nombre: "Planilla de cotizaciones de noviembre",
      texto: "Planilla de cotizaciones previsionales de noviembre de 2026. Pinturas Soto Limitada. Dato inventado para la demo.",
      creadoEn: momento("2026-12-10T10:00:00"),
      subidoPorId: "contratista",
    },
  });
  await db.hallazgo.create({
    data: {
      ...comun,
      asignacionId: DEUDOR.asignacionId,
      cierreMesId: cierre.id,
      cruce: "practica_pago",
      regla: "sin_cotizar",
      gravedad: "no_apto",
      origen: "codigo",
      descripcion: `${DEUDOR.nombre} trabajó ${DEUDOR.dias} días en noviembre y no aparece en la planilla de cotizaciones.`,
      evidencias: [
        { clase: "ausencia", documentoId: planilla.id, falta: `${DEUDOR.nombre} en la planilla de cotizaciones de noviembre` },
      ],
      creadoEn: momento("2026-12-10T10:05:00"),
    },
  });
}

/** Agrega lo que falte en una base que ya tiene la demo, sin tocar lo demás. Dice qué agregó. */
export async function completarCasos(db: typeof Base): Promise<string[]> {
  const agregado: string[] = [];
  const [marco, pintores, deudor, cierre] = await Promise.all([
    db.contratoMarco.count({ where: { id: "marco-pintura" } }),
    db.trabajador.count({ where: { id: { in: PINTORES.map((p) => p.id) } } }),
    db.asignacion.count({ where: { id: DEUDOR.asignacionId } }),
    db.cierreMes.count({ where: { asignacionId: DEUDOR.asignacionId, periodo: DEUDOR.periodo } }),
  ]);
  if (marco > 0 && pintores === 0) {
    await cargarPorVencer(db);
    agregado.push("tres pintores con contrato por vencer");
  }
  if (deudor > 0 && cierre === 0) {
    await cargarCotizacionesPendientes(db);
    agregado.push("las cotizaciones pendientes de noviembre de Hernán Poblete");
  }
  // Antes de separar los textos por lado, el motivo de un rechazo quedaba a la vista de las
  // dos partes. Esos pasos pasan a ser solo del lado de quien rechazó.
  const separados = await db.$executeRaw`
    UPDATE "PasoCaso" p
    SET "soloPara" = CASE WHEN u.rol = 'contratista' THEN 'contratista' ELSE 'mandante' END
    FROM "Usuario" u
    WHERE u.id = p."usuarioId" AND p."soloPara" IS NULL AND p.texto LIKE '% rechazó la propuesta: «%'`;
  if (separados > 0) agregado.push(`la separación por lado de ${separados} rechazos anteriores`);
  return agregado;
}
