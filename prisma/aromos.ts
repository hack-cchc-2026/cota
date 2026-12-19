import "dotenv/config";
import { pathToFileURL } from "node:url";
import type { db as Base } from "@/lib/db";
import { formatearRut } from "@/lib/reglas";
import { fechaEnChile } from "@/lib/reglas/fechas";
import { FichaTrabajador } from "@/lib/tipos";
import { codigoDeEnlace as enlace } from "@/lib/sesion/firma";

// Una segunda obra de Constructora Andes, para ver varias obras a la vez. Todo inventado.
//
// - Enfierradura Maipo, al día: tres enfierradores aptos, con ingreso aprobado, contrato
//   vigente hasta marzo y el cierre de noviembre con su F30-1 y su planilla de cotizaciones.
// - Moldajes Cordillera, con algo por mirar: uno de sus dos carpinteros tiene el contrato
//   por vencer en cuatro días.
// No trae casos ni eventos: el agente no ha trabajado en esta obra.

const OBRA = {
  id: "aromos",
  nombre: "Condominio Los Aromos",
  direccion: "Avenida Los Pajaritos 3200, comuna de Maipú, Santiago",
} as const;

const RESPONSABLE = {
  id: "administrador-aromos",
  nombre: "Carolina Fuentealba Rivas",
  email: "carolina.fuentealba@constructoraandes.example",
} as const;

const CORDILLERA = { id: "cordillera", rut: "76.831.245-1", razonSocial: "Moldajes Cordillera Limitada", representante: "Patricio Lagos Vera" };
const MAIPO = { id: "maipo", rut: "77.264.518-K", razonSocial: "Enfierradura Maipo Limitada", representante: "Raúl Cifuentes Mella" };

const MARCOS = [
  { id: "marco-aromos-enfierradura", empresa: MAIPO, faena: "enfierradura", funcion: "enfierrador", subidoPorId: "contratista-maipo" },
  { id: "marco-aromos-moldaje", empresa: CORDILLERA, faena: "moldaje", funcion: "carpintero de moldajes", subidoPorId: null },
] as const;

type Persona = { id: string; nombre: string; rut: string; domicilio: string; marco: (typeof MARCOS)[number]; termino: (hoy: string) => string };

const AL_DIA = () => "2027-03-31";
const POR_VENCER = (hoy: string) => sumarDias(hoy, 4);

const PERSONAS: Persona[] = [
  { id: "aromos-1", nombre: "Ignacio Andrés Pizarro Lobos", rut: "16.523.874-5", domicilio: "Pasaje Los Quillayes 455, comuna de Maipú", marco: MARCOS[0], termino: AL_DIA },
  { id: "aromos-2", nombre: "Claudio Esteban Saavedra Rojas", rut: "17.284.519-3", domicilio: "Calle El Olivillo 2140, comuna de Cerrillos", marco: MARCOS[0], termino: AL_DIA },
  { id: "aromos-3", nombre: "Juan Pablo Contreras Muñoz", rut: "18.936.542-K", domicilio: "Avenida Cuatro Poniente 870, comuna de Maipú", marco: MARCOS[0], termino: AL_DIA },
  { id: "aromos-4", nombre: "Héctor Manuel Valenzuela Soto", rut: "15.872.364-6", domicilio: "Pasaje Las Violetas 61, comuna de Padre Hurtado", marco: MARCOS[1], termino: POR_VENCER },
  { id: "aromos-5", nombre: "Felipe Ignacio Navarro Díaz", rut: "17.659.823-9", domicilio: "Calle Los Copihues 1320, comuna de Maipú", marco: MARCOS[1], termino: AL_DIA },
];

const INICIO = "2026-11-02";
const NOVIEMBRE = { periodo: "2026-11", dias: 20 };
const PAPELES = [
  ["derecho_a_saber", "Derecho a saber"],
  ["elementos_de_proteccion_personal", "Entrega de elementos de protección personal"],
  ["reglamento_interno", "Entrega del reglamento interno"],
] as const;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const momento = (iso: string) => new Date(`${iso}-03:00`);
const dia = (fecha: string) => new Date(`${fecha}T00:00:00Z`);
function sumarDias(fecha: string, dias: number) {
  return new Date(Date.parse(`${fecha}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
}
const enPalabras = (fecha: string) => {
  const [anio, mes, numero] = fecha.split("-").map(Number);
  return `${numero} de ${MESES[mes! - 1]} de ${anio}`;
};
const rutValido = (rut: string) => {
  const formateado = formatearRut(rut);
  if (!formateado) throw new Error(`RUT inválido en los datos de la demo: ${rut}`);
  return formateado;
};

function contrato(persona: Persona, termino: string) {
  const { empresa, funcion: oficio, faena } = persona.marco;
  const funcion = `El Trabajador se desempeñará como ${oficio}, en la faena de ${faena} de la obra.`;
  const lugar = `Los servicios se prestarán en la obra ${OBRA.nombre}, ubicada en ${OBRA.direccion}.`;
  const sueldo = "El Trabajador recibirá un sueldo base mensual de $720.000, que se pagará el último día hábil de cada mes.";
  const duracion = `El contrato comienza el ${enPalabras(INICIO)} y termina el ${enPalabras(termino)}.`;
  const texto = [
    `En Santiago, a 28 de octubre de 2026, entre ${empresa.razonSocial}, RUT ${empresa.rut}, representada por don ${empresa.representante}, en adelante «el Empleador»; y ${persona.nombre}, cédula de identidad ${persona.rut}, de nacionalidad chilena, con domicilio en ${persona.domicilio}, en adelante «el Trabajador», se conviene el siguiente contrato de trabajo a plazo fijo:`,
    `Primero: Función. ${funcion}`,
    `Segundo: Lugar de trabajo. ${lugar}`,
    "Tercero: Jornada. La jornada será de lunes a viernes de 8:00 a 17:30 horas, con una hora de colación.",
    `Cuarto: Remuneración. ${sueldo}`,
    `Quinto: Duración. ${duracion}`,
    `Firman en dos ejemplares: ${empresa.representante}, por el Empleador, y el Trabajador.`,
  ].join("\n\n");
  const dato = (campo: FichaTrabajador["datos"][number]["campo"], valor: string, cita: string) => {
    if (!texto.includes(cita)) throw new Error(`La cita de «${campo}» no está en el contrato de ${persona.nombre}.`);
    return { campo, valor, pagina: 1, texto: cita };
  };
  const ficha = FichaTrabajador.parse({
    tipo: "contrato_trabajo",
    titulo: "Contrato de trabajo a plazo fijo",
    datos: [
      dato("empleador_nombre", empresa.razonSocial, empresa.razonSocial),
      dato("empleador_rut", empresa.rut, `RUT ${empresa.rut}`),
      dato("trabajador_nombre", persona.nombre, persona.nombre),
      dato("trabajador_rut", persona.rut, `cédula de identidad ${persona.rut}`),
      dato("fecha_documento", "2026-10-28", "a 28 de octubre de 2026"),
      dato("funcion", oficio, funcion),
      dato("lugar", `${OBRA.nombre}, ubicada en ${OBRA.direccion}`, lugar),
      dato("remuneracion", "720000", "sueldo base mensual de $720.000"),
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

export async function cargarAromos(db: typeof Base, hoy: string = fechaEnChile()) {
  await db.empresa.upsert({
    where: { id: CORDILLERA.id },
    update: {},
    create: { id: CORDILLERA.id, tipo: "contratista", rut: rutValido(CORDILLERA.rut), razonSocial: CORDILLERA.razonSocial },
  });
  await db.obra.create({ data: { ...OBRA, mandanteId: "andes" } });
  const aromos = { connect: { id: OBRA.id } };
  await db.usuario.create({ data: { ...RESPONSABLE, empresaId: "andes", rol: "administrador_obra", obras: aromos } });
  await db.usuario.update({ where: { id: "administrador" }, data: { obras: aromos } });

  for (const marco of MARCOS) {
    await db.contratoMarco.create({
      data: {
        id: marco.id,
        obraId: OBRA.id,
        contratistaId: marco.empresa.id,
        faena: marco.faena,
        fechaInicio: dia("2026-11-02"),
        fechaTermino: dia("2027-05-31"),
        reglasConfirmadasPorMandanteEn: momento("2026-10-26T10:00:00"),
        reglasConfirmadasPorContratistaEn: momento("2026-10-26T17:00:00"),
      },
    });
  }

  for (const persona of PERSONAS) {
    const { marco } = persona;
    const asignacionId = `asignacion-${persona.id}`;
    const { texto, ficha } = contrato(persona, persona.termino(hoy));
    await db.trabajador.create({
      data: { id: persona.id, contratistaId: marco.empresa.id, nombre: persona.nombre, rut: rutValido(persona.rut), enlace: enlace(persona.id) },
    });
    await db.asignacion.create({
      data: {
        id: asignacionId,
        trabajadorId: persona.id,
        contratoMarcoId: marco.id,
        funcion: marco.funcion,
        sueldo: 720_000,
        jornada: "lunes a viernes de 8:00 a 17:30 horas, con una hora de colación",
        veredicto: "apto",
        veredictoRazon: "El contrato nombra la obra, la función calza con la faena, las fechas caben en el contrato marco y están las dos firmas.",
        veredictoEn: momento("2026-10-30T09:00:00"),
        ingreso: "aprobado",
        ingresoDecididoEn: momento("2026-10-30T12:00:00"),
      },
    });
    await db.documento.createMany({
      data: [
        {
          id: `${persona.id}-contrato`,
          obraId: OBRA.id,
          contratoMarcoId: marco.id,
          asignacionId,
          tipo: "contrato_trabajo",
          nombre: "Contrato de trabajo",
          mime: "text/markdown",
          texto,
          lectura: ficha,
          leidoEn: momento("2026-10-30T08:55:00"),
          creadoEn: momento("2026-10-30T08:50:00"),
          subidoPorId: marco.subidoPorId,
        },
        ...PAPELES.map(([papel, nombre]) => ({
          id: `${persona.id}-${papel}`,
          obraId: OBRA.id,
          contratoMarcoId: marco.id,
          asignacionId,
          tipo: "papel_legajo" as const,
          papel,
          nombre,
          creadoEn: momento("2026-10-30T08:50:00"),
          subidoPorId: marco.subidoPorId,
        })),
      ],
    });
    await db.propuesta.create({
      data: {
        id: `ingreso-${persona.id}`,
        tipo: "ingreso",
        estado: "aprobada",
        obraId: OBRA.id,
        contratoMarcoId: marco.id,
        asignacionId,
        fundamento: "El contrato calza con el contrato marco y el legajo está completo.",
        decididaPorId: RESPONSABLE.id,
        decididaEn: momento("2026-10-30T12:00:00"),
        creadaEn: momento("2026-10-30T09:00:00"),
      },
    });
    await db.cierreMes.create({
      data: { asignacionId, periodo: NOVIEMBRE.periodo, diasTrabajados: NOVIEMBRE.dias, diasCotizados: NOVIEMBRE.dias, diasPagados: NOVIEMBRE.dias },
    });
  }

  // Noviembre cerrado en los dos contratos: el F30-1 y la planilla de cotizaciones.
  for (const marco of MARCOS) {
    const nombre = marco.empresa.razonSocial;
    await db.documento.createMany({
      data: [
        {
          id: `${marco.id}-f30-2026-11`,
          obraId: OBRA.id,
          contratoMarcoId: marco.id,
          tipo: "otro",
          nombre: "Certificado F30-1",
          fecha: dia("2026-11-01"),
          texto: `Certificado F30-1 de cumplimiento de obligaciones laborales y previsionales de ${nombre}, noviembre de 2026. Dato inventado para la demo.`,
          creadoEn: momento("2026-12-09T10:00:00"),
          subidoPorId: marco.subidoPorId,
        },
        {
          id: `${marco.id}-cotizaciones-2026-11`,
          obraId: OBRA.id,
          contratoMarcoId: marco.id,
          tipo: "planilla_cotizaciones",
          nombre: "Planilla de cotizaciones de noviembre",
          fecha: dia("2026-11-01"),
          texto: `Planilla de cotizaciones previsionales de noviembre de 2026 de ${nombre}, con todos sus trabajadores de la obra. Dato inventado para la demo.`,
          creadoEn: momento("2026-12-09T10:00:00"),
          subidoPorId: marco.subidoPorId,
        },
      ],
    });
  }
}

/** Solo en una base que ya tiene la demo y todavía no tiene esta obra. */
export async function completarAromos(db: typeof Base): Promise<boolean> {
  const [obra, andes, maipo, administrador] = await Promise.all([
    db.obra.count({ where: { id: OBRA.id } }),
    db.empresa.count({ where: { id: "andes" } }),
    db.empresa.count({ where: { id: MAIPO.id } }),
    db.usuario.count({ where: { id: "administrador" } }),
  ]);
  if (obra > 0 || andes === 0 || maipo === 0 || administrador === 0) return false;
  await cargarAromos(db);
  return true;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  void import("@/lib/db").then(async ({ db }) => {
    console.log((await completarAromos(db)) ? "Se agregó Condominio Los Aromos." : "La obra ya estaba, o falta la demo base.");
    await db.$disconnect();
  });
}
