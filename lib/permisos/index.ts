import { PAPEL_DE_AUSENCIA } from "@/lib/reglas";
import type { Prisma } from "@/prisma/generated/client";
import type { Rol, TipoDocumento } from "@/prisma/generated/enums";

/**
 * Quién mira. Una persona con cuenta, un trabajador que entró con su enlace, o el agente
 * actuando por cuenta de una de las partes de una obra.
 */
export type Quien =
  | { tipo: "usuario"; usuarioId: string; rol: Rol; empresaId: string }
  | { tipo: "trabajador"; trabajadorId: string }
  | { tipo: "parte"; rol: "mandante" | "contratista"; empresaId: string; obraId: string };

// Provisorio: qué documentos puede pedir el mandante por su derecho de información lo tiene
// que confirmar legal (CLAUDE.md, sección 15). Hasta entonces ve los laborales y previsionales
// y no ve lo demás que haya subido el trabajador o el contratista.
const DOCUMENTOS_DEL_MANDANTE: TipoDocumento[] = [
  "contrato_marco",
  "contrato_trabajo",
  "anexo",
  "papel_legajo",
  "asistencia",
  "planilla_pago",
  "planilla_cotizaciones",
];

const DOCUMENTOS_DEL_TRABAJADOR: TipoDocumento[] = ["contrato_trabajo", "anexo", "papel_legajo"];

const NADA = { id: { in: [] as string[] } };

/**
 * Lo que puede ver quien mira: un filtro por tabla, listo para poner en el `where` de la
 * consulta. Toda consulta a la base lleva el suyo, combinado con `AND` si busca algo más:
 *
 *   const ver = alcance(quien);
 *   db.trabajador.findMany({ where: { AND: [ver.trabajadores, { nombre: … }] } });
 *
 * Una fila fuera del alcance no aparece, aunque se pida por su id.
 */
export function alcance(quien: Quien) {
  if (quien.tipo === "trabajador") return deTrabajador(quien.trabajadorId);
  if (quien.tipo === "usuario" && quien.rol === "portero") return dePorteria(quien.empresaId, quien.usuarioId);
  if (quien.rol === "contratista") {
    return deContratista(quien.empresaId, quien.tipo === "parte" ? quien.obraId : null);
  }
  // Una persona de la constructora ve las obras donde está puesta; el agente, la del evento.
  return deMandante(
    quien.empresaId,
    quien.tipo === "parte"
      ? { id: quien.obraId, mandanteId: quien.empresaId }
      : { mandanteId: quien.empresaId, usuarios: { some: { id: quien.usuarioId } } },
  );
}
export type Alcance = ReturnType<typeof alcance>;

// Lo que pasa entre el trabajador y su empleador antes de que haya contrato: la constructora
// no ve esos hechos en la bitácora ni los avisos que el trabajador le deja a su empleador
// (las claves son las que escribe `app/trabajador/acciones.ts`).
const ENTRE_TRABAJADOR_Y_EMPLEADOR = [
  "enviar_solicitud",
  "aceptar_consentimiento",
  "guardar_datos_de_contratacion",
  "invitar_trabajador",
  "aceptar_solicitud",
  "rechazar_solicitud",
  "renovar_enlace",
  "registrar_ausencia",
  "retirar_ausencia",
  "reemplazar_aviso",
];
// Con «ausencia:» van los avisos de permisos, vacaciones y licencias, que dicen de qué se trata: la
// constructora recibe aparte solo las fechas.
const DEL_TRABAJADOR_A_SU_EMPLEADOR = ["solicitud-enviada:", "objetado:", "ausencia:"];

function deMandante(empresaId: string, obra: Prisma.ObraWhereInput) {
  const contratoMarco: Prisma.ContratoMarcoWhereInput = { obra };
  const documentos: Prisma.DocumentoWhereInput = {
    obra,
    OR: [
      { tipo: { in: DOCUMENTOS_DEL_MANDANTE } },
      // El certificado F30-1 se guarda como «otro» papel del contrato marco, fuera de la carpeta
      // de un trabajador. Se emite justamente para que lo vea la empresa principal.
      // Un archivo de una carpeta que todavía nadie asignó no entra: puede ser de cualquiera.
      { tipo: "otro", asignacionId: null, contratoMarcoId: { not: null }, carpetaId: null },
    ],
  };
  // Quien solo postuló, o no siguió, todavía no es trabajador del contratista: la constructora
  // lo ve recién cuando su empleador aceptó la solicitud o lo cargó él mismo.
  const asignaciones: Prisma.AsignacionWhereInput = {
    contratoMarco,
    OR: [{ solicitud: null }, { solicitud: { estado: "aceptada" } }],
  };
  return {
    empresas: { OR: [{ id: empresaId }, { contratosMarco: { some: contratoMarco } }] },
    obras: obra,
    contratosMarco: contratoMarco,
    asignaciones,
    trabajadores: { asignaciones: { some: asignaciones } },
    documentos,
    firmas: { documento: documentos },
    hallazgos: { obra },
    casos: { obra },
    // La carpeta es el trabajo del contratista para ordenar a su gente: la constructora ve el
    // resultado en cada legajo, no los archivos sueltos.
    carpetas: NADA,
    // Lo que escribió el contratista al rechazar o al mover un archivo es de su lado: la
    // constructora ve los criterios que pusieron sus propias personas.
    correcciones: { obra, usuario: { rol: { not: "contratista" } } },
    propuestas: { obra },
    // Ve que un contratista recibió un aviso, salvo lo que el trabajador le escribió a su
    // empleador: que mandó su solicitud o que no está de acuerdo con un documento.
    avisos: {
      obra,
      paraTrabajadorId: null,
      OR: [{ clave: null }, { NOT: { OR: DEL_TRABAJADOR_A_SU_EMPLEADOR.map((inicio) => ({ clave: { startsWith: inicio } })) } }],
    },
    fichasDiarias: { contratoMarco },
    registrosDia: { obra },
    cierresMes: { asignacion: { contratoMarco } },
    // Lo que el trabajador hizo con su solicitud y sus datos de contratación es entre él y su
    // empleador: el mandante no ve esos datos, y tampoco el hecho.
    bitacora: {
      obra,
      accion: { notIn: [...ENTRE_TRABAJADOR_Y_EMPLEADOR] },
      // El rechazo del contratista lleva su motivo, que es solo de su lado.
      NOT: { accion: "rechazar_caso", usuario: { is: { rol: "contratista" } } },
    },
    // La solicitud, los consentimientos y los datos de previsión, salud y banco son entre
    // el trabajador y su empleador.
    solicitudes: NADA,
    consentimientos: NADA,
    datosContratacion: NADA,
  } satisfies Filtros;
}

/**
 * El portero de una obra: sabe quién está cargado para entrar y nada más. Ve el nombre y el
 * RUT de la gente de sus obras para responder en la puerta, nunca sus documentos, contratos,
 * sueldos, casos ni avisos. Las consultas de la portería leen solo esos campos.
 */
function dePorteria(empresaId: string, usuarioId: string) {
  const obra: Prisma.ObraWhereInput = { mandanteId: empresaId, usuarios: { some: { id: usuarioId } } };
  const asignaciones: Prisma.AsignacionWhereInput = {
    contratoMarco: { obra },
    OR: [{ solicitud: null }, { solicitud: { estado: "aceptada" } }],
  };
  return {
    empresas: { id: empresaId },
    obras: obra,
    contratosMarco: NADA,
    asignaciones,
    trabajadores: { asignaciones: { some: asignaciones } },
    documentos: NADA,
    firmas: NADA,
    hallazgos: NADA,
    casos: NADA,
    carpetas: NADA,
    correcciones: NADA,
    propuestas: NADA,
    avisos: NADA,
    fichasDiarias: NADA,
    registrosDia: NADA,
    cierresMes: NADA,
    bitacora: NADA,
    solicitudes: NADA,
    consentimientos: NADA,
    datosContratacion: NADA,
  } satisfies Filtros;
}

function deContratista(empresaId: string, obraId: string | null) {
  const contratoMarco: Prisma.ContratoMarcoWhereInput = {
    contratistaId: empresaId,
    ...(obraId ? { obraId } : {}),
  };
  const asignacion: Prisma.AsignacionWhereInput = { contratoMarco };
  const suyo = { OR: [{ contratoMarco }, { asignacion }] };
  const documentos: Prisma.DocumentoWhereInput = suyo;
  return {
    empresas: { OR: [{ id: empresaId }, { obras: { some: { contratosMarco: { some: contratoMarco } } } }] },
    obras: { contratosMarco: { some: contratoMarco } },
    contratosMarco: contratoMarco,
    asignaciones: asignacion,
    trabajadores: { contratistaId: empresaId },
    // Su libro de asistencia cuelga de su contrato marco y lo ve entero. Un archivo de toda
    // la obra, como el del control biométrico, trae gente de otros contratistas: de ese ve
    // solo las filas de su gente, en registrosDia.
    documentos,
    firmas: { documento: documentos },
    hallazgos: suyo,
    casos: suyo,
    carpetas: { contratoMarco },
    correcciones: { asignacion },
    // Una sanción la ve recién cuando una persona de la constructora la aprobó.
    propuestas: {
      AND: [suyo, { OR: [{ tipo: { in: ["ingreso", "envio_a_firma"] } }, { estado: "aprobada" }] }],
    },
    avisos: { paraEmpresaId: empresaId, ...(obraId ? { obraId } : {}) },
    fichasDiarias: { contratoMarco },
    registrosDia: {
      OR: [{ asignacion }, { fichaDiaria: { contratoMarco } }, { asistenciaDocumento: { contratoMarco } }],
    },
    cierresMes: { asignacion },
    bitacora: NADA,
    solicitudes: { asignacion },
    consentimientos: { trabajador: { contratistaId: empresaId } },
    datosContratacion: { trabajador: { contratistaId: empresaId } },
  } satisfies Filtros;
}

function deTrabajador(trabajadorId: string) {
  const asignacion: Prisma.AsignacionWhereInput = { trabajadorId };
  // Un borrador del agente no es suyo todavía: lo ve cuando su empleador aprueba enviárselo a firma.
  const documentos: Prisma.DocumentoWhereInput = {
    asignacion,
    OR: [
      { tipo: { in: DOCUMENTOS_DEL_TRABAJADOR }, OR: [{ origen: "subido" }, { enviadoAFirmaEn: { not: null } }] },
      // El comprobante de un permiso, vacaciones, falta o licencia: cuando se lo mandan o queda registrado.
      {
        tipo: "otro",
        papel: PAPEL_DE_AUSENCIA,
        OR: [{ enviadoAFirmaEn: { not: null } }, { clasificacion: { path: ["registradaEn"], string_starts_with: "2" } }],
      },
    ],
  };
  return {
    empresas: {
      OR: [
        { trabajadores: { some: { id: trabajadorId } } },
        { obras: { some: { contratosMarco: { some: { asignaciones: { some: asignacion } } } } } },
      ],
    },
    obras: { contratosMarco: { some: { asignaciones: { some: asignacion } } } },
    // El contrato marco es entre las dos empresas.
    contratosMarco: NADA,
    asignaciones: asignacion,
    trabajadores: { id: trabajadorId },
    documentos,
    firmas: { documento: documentos },
    hallazgos: NADA,
    // Un caso suyo lo ve solo si el agente lo escribió también para él.
    casos: { asignacion, textoTrabajador: { not: null } },
    carpetas: NADA,
    correcciones: NADA,
    propuestas: NADA,
    avisos: { paraTrabajadorId: trabajadorId },
    fichasDiarias: NADA,
    registrosDia: { asignacion },
    cierresMes: NADA,
    bitacora: NADA,
    solicitudes: { asignacion },
    consentimientos: { trabajadorId },
    datosContratacion: { trabajadorId },
  } satisfies Filtros;
}

type Filtros = {
  empresas: Prisma.EmpresaWhereInput;
  obras: Prisma.ObraWhereInput;
  contratosMarco: Prisma.ContratoMarcoWhereInput;
  asignaciones: Prisma.AsignacionWhereInput;
  trabajadores: Prisma.TrabajadorWhereInput;
  documentos: Prisma.DocumentoWhereInput;
  firmas: Prisma.FirmaElectronicaWhereInput;
  hallazgos: Prisma.HallazgoWhereInput;
  casos: Prisma.CasoWhereInput;
  carpetas: Prisma.CarpetaWhereInput;
  correcciones: Prisma.CorreccionWhereInput;
  propuestas: Prisma.PropuestaWhereInput;
  avisos: Prisma.AvisoWhereInput;
  fichasDiarias: Prisma.FichaDiariaWhereInput;
  registrosDia: Prisma.RegistroDiaWhereInput;
  cierresMes: Prisma.CierreMesWhereInput;
  bitacora: Prisma.BitacoraWhereInput;
  solicitudes: Prisma.SolicitudWhereInput;
  consentimientos: Prisma.ConsentimientoWhereInput;
  datosContratacion: Prisma.DatosContratacionWhereInput;
};

// Qué puede hacer cada rol. Ver no es poder: el servidor comprueba las dos cosas.
const ACCIONES = {
  subir_contrato_marco: ["administrador_obra"],
  confirmar_reglas: ["administrador_obra", "contratista"],
  decidir_sancion: ["administrador_obra"],
  corregir_veredicto: ["administrador_obra", "administrativo_obra"],
  retirar_criterio: ["administrador_obra"],
  responder_reclamo: ["administrador_obra", "administrativo_obra"],
  agregar_contratista: ["administrador_obra"],
  crear_obra: ["administrador_obra"],
  reintentar_evento: ["administrador_obra", "administrativo_obra"],
  pedir_parte: ["administrador_obra", "administrativo_obra"],
  pedir_resumen_semanal: ["administrador_obra", "administrativo_obra", "contratista"],
  // La carpeta ordenada para la Dirección del Trabajo o la mutual: la prepara la constructora.
  preparar_fiscalizacion: ["administrador_obra", "administrativo_obra"],
  aprobar_ingreso: ["administrativo_obra"],
  cargar_asistencia: ["administrativo_obra"],
  conectar_asistencia: ["administrador_obra", "administrativo_obra"],
  cargar_trabajador: ["contratista"],
  registrar_ausencia: ["contratista"],
  subir_carpeta: ["contratista"],
  pedir_desvinculacion: ["contratista"],
  ordenar_carpeta: ["contratista"],
  cerrar_ficha_del_dia: ["contratista"],
  enviar_a_firma: ["contratista"],
  decidir_caso: ["administrador_obra", "administrativo_obra", "contratista"],
  observar_caso: ["administrador_obra", "administrativo_obra"],
  // Quien decide una clase de propuesta puede dejar que el agente la haga solo; quitarlo, cualquiera de las dos partes.
  dar_permiso_al_agente: ["contratista"],
  quitar_permiso_al_agente: ["administrador_obra", "administrativo_obra", "contratista"],
  cargar_cierre_de_mes: ["contratista"],
  // Preguntar en la puerta si alguien entra. La constructora también, para probarlo.
  consultar_porteria: ["portero", "administrador_obra", "administrativo_obra"],
} satisfies Record<string, Rol[]>;
export type Accion = keyof typeof ACCIONES;

/** Solo una persona con cuenta hace estas cosas: ni el agente ni el trabajador. */
export function puede(quien: Quien, accion: Accion): boolean {
  return quien.tipo === "usuario" && (ACCIONES[accion] as Rol[]).includes(quien.rol);
}

/**
 * A quiénes puede poner en una obra quien la crea: la gente de su propia constructora. Nunca
 * alguien de otra empresa, y a nadie si quien pregunta no es de una constructora.
 */
export function colegasDe(quien: Quien): Prisma.UsuarioWhereInput {
  if (quien.tipo !== "usuario" || quien.rol === "contratista" || quien.rol === "portero") return NADA;
  return { empresaId: quien.empresaId, rol: { in: ["administrador_obra", "administrativo_obra"] } };
}
