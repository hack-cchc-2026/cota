import { db } from "@/lib/db";
import { encolar } from "@/lib/eventos";
import { alcance, puede, type Quien } from "@/lib/permisos";
import { fechaEnChile, horaEnChile } from "@/lib/reglas";
import { decidirEntrada, MOTIVO, type Motivo } from "./decidir";
import { suspensionesVigentes } from "./suspension";
import { reconocer, type Persona } from "./entender";
import { avisoDeDesconocido, avisoDeEntrada, avisoDeIntento, responder } from "./frases";

export { decidirEntrada, MOTIVO } from "./decidir";
export { leerRut, reconocer } from "./entender";

type Usuario = Extract<Quien, { tipo: "usuario" }>;

export type Resultado = "autorizado" | "no_autorizado" | "no_registrado" | "no_encontrado" | "ambiguo";

export type RespuestaDePorteria = {
  /** La consulta guardada: con ella se pide la voz de la respuesta. */
  id: string;
  resultado: Resultado;
  /** Lo que dice la voz, entero. */
  respuesta: string;
  /** Para la pantalla: el nombre, o qué falta para saber quién es. */
  titulo: string;
  /** La frase corta debajo del nombre. */
  motivo: string;
  hora: string;
};

const comoIso = (fecha: Date | null) => fecha?.toISOString().slice(0, 10) ?? null;
const comoFecha = (dia: string) => new Date(`${dia}T00:00:00Z`);

/** Las obras donde quien mira puede preguntar en la puerta. */
export async function obrasDePorteria(quien: Quien) {
  if (!puede(quien, "consultar_porteria")) return [];
  return db.obra.findMany({ where: alcance(quien).obras, select: { id: true, nombre: true }, orderBy: { nombre: "asc" } });
}

async function obraDePorteria(quien: Usuario, obraId: string) {
  if (!puede(quien, "consultar_porteria")) return null;
  return db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] }, select: { id: true, nombre: true, mandanteId: true } });
}

/**
 * La pregunta del portero: ¿puede entrar esta persona? Responde en el momento, sin el agente.
 * Deja la consulta registrada; si la persona entra, es su entrada del día. Si no puede entrar,
 * avisa a su empleador y a la constructora y deja un evento para que el agente siga el caso.
 * null si quien pregunta no puede preguntar por esa obra.
 */
export async function preguntarEnPorteria(
  quien: Usuario,
  obraId: string,
  pregunta: string,
  via: "voz" | "escrito",
  ahora: Date = new Date(),
): Promise<RespuestaDePorteria | null> {
  const obra = await obraDePorteria(quien, obraId);
  if (!obra) return null;
  const dia = fechaEnChile(ahora);
  const hora = horaEnChile(ahora);
  const ver = alcance(quien);

  // Solo nombre, RUT y empresa: lo que el portero puede saber de cada uno.
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { contratoMarco: { obraId } }] },
    select: {
      id: true,
      trabajador: { select: { nombre: true, rut: true } },
      contratoMarco: { select: { contratistaId: true, contratista: { select: { razonSocial: true } } } },
    },
  });
  const personas: Persona[] = asignaciones.map((a) => ({
    asignacionId: a.id,
    nombre: a.trabajador.nombre,
    rut: a.trabajador.rut,
    contratistaId: a.contratoMarco.contratistaId,
    contratista: a.contratoMarco.contratista.razonSocial,
  }));
  const reconocido = reconocer(pregunta, personas);
  const registro = { obraId, usuarioId: quien.usuarioId, fecha: comoFecha(dia), pregunta: pregunta.slice(0, 500), via, creadaEn: ahora };

  if (reconocido.tipo !== "una") {
    const sin = sinPersona(reconocido);
    const { resultado, titulo, motivo } = sin;
    let { respuesta } = sin;
    const rut = reconocido.tipo === "ninguna" ? reconocido.rut : null;
    // Alguien que no existe en el sistema: el administrador tiene que saberlo. Solo a la
    // constructora: ningún contratista recibe avisos de un RUT que no es suyo.
    if (rut) {
      const clave = `porteria:${obraId}:${dia}:rut:${rut}`;
      const aviso = avisoDeDesconocido({ hora, rut, obra: obra.nombre });
      const avisado = await guardarAviso(() =>
        db.aviso.upsert({
          where: { clave },
          update: { ...aviso, leidoEn: null },
          create: { clave, tipo: "aviso", obraId, paraEmpresaId: obra.mandanteId, ...aviso },
        }),
      );
      if (!avisado) respuesta = responder.noRegistrado(false);
    }
    const { id } = await db.consultaPorteria.create({ data: { ...registro, resultado, motivo, respuesta, rut } });
    return { id, resultado, respuesta, titulo, motivo, hora };
  }

  const { persona } = reconocido;
  const mismas = persona.rut ? personas.filter((p) => p.rut === persona.rut) : [persona];
  // El portero no ve los hallazgos: de ellos sale solo la regla, para decir el motivo en general.
  const estados = await db.asignacion.findMany({
    where: { AND: [ver.asignaciones, { id: { in: mismas.map((p) => p.asignacionId) } }] },
    select: {
      id: true,
      veredicto: true,
      ingreso: true,
      contratoMarcoId: true,
      contratoMarco: { select: { fechaInicio: true, fechaTermino: true } },
      hallazgos: { where: { estado: "abierto", cruce: { not: "practica_pago" } }, select: { regla: true } },
    },
  });
  const suspendidas = await suspensionesVigentes(estados.map((e) => e.id));
  // Con dos asignaciones en la obra basta una que lo deje entrar; si ninguna, la primera dice por qué.
  const decisiones = estados.map((e) =>
    decidirEntrada(
      {
        veredicto: e.veredicto,
        ingreso: e.ingreso,
        inicioMarco: comoIso(e.contratoMarco.fechaInicio),
        terminoMarco: comoIso(e.contratoMarco.fechaTermino),
        reglasAbiertas: e.hallazgos.map((h) => h.regla),
        suspension: suspendidas.get(e.id) ?? null,
      },
      dia,
    ),
  );
  const indice = Math.max(0, decisiones.findIndex((d) => d.entra));
  const elegida = estados[indice];
  const decision = decisiones[indice];
  if (!elegida || !decision) return null;
  const esta = mismas.find((p) => p.asignacionId === elegida.id) ?? persona;
  const base = { ...registro, rut: esta.rut, nombre: esta.nombre, asignacionId: esta.asignacionId, contratistaId: esta.contratistaId };

  if (decision.entra) {
    const antes = await db.consultaPorteria.findFirst({
      where: { obraId, fecha: comoFecha(dia), asignacionId: esta.asignacionId, entro: true },
      orderBy: { creadaEn: "asc" },
    });
    const horaDeEntrada = antes ? horaEnChile(antes.creadaEn) : hora;
    const respuesta = responder.autorizado(esta.nombre, nombreCorto(esta.contratista), horaDeEntrada);
    const { id } = await db.consultaPorteria.create({
      data: { ...base, resultado: "autorizado", motivo: "Puede entrar", respuesta, entro: !antes },
    });
    // Si antes no pudo entrar, el aviso del día pasa a decir que ya entró, y vuelve a estar por leer.
    if (!antes) {
      await guardarAviso(() =>
        db.aviso.updateMany({
          where: { clave: { startsWith: `porteria:${dia}:${esta.asignacionId}:` } },
          data: { ...avisoDeEntrada({ hora, nombre: esta.nombre, obra: obra.nombre }), leidoEn: null },
        }),
      );
    }
    // Si el agente lleva un caso por un intento anterior, que lo cierre.
    const caso = await db.caso.findUnique({ where: { clave: claveDelCaso(esta.asignacionId) }, select: { estado: true } });
    if (caso && caso.estado !== "cerrado") {
      await dejarEvento(obra, elegida.contratoMarcoId, esta.asignacionId, { entro: true, motivo: "", hora, dia });
    }
    return { id, resultado: "autorizado", respuesta, titulo: esta.nombre, motivo: `Puede entrar. Ingreso a las ${horaDeEntrada}.`, hora };
  }

  const motivo: Motivo = decision.motivo;
  const contratista = nombreCorto(esta.contratista);
  const intentosAntes = await db.consultaPorteria.count({
    where: { obraId, fecha: comoFecha(dia), asignacionId: esta.asignacionId, resultado: "no_autorizado" },
  });

  // Un aviso por persona y por día a cada parte. Si vuelve a intentar, el mismo aviso cuenta el
  // intento y queda otra vez por leer.
  const aviso = avisoDeIntento({ hora, nombre: esta.nombre, contratista, obra: obra.nombre, motivo, intento: intentosAntes + 1 });
  const comun = { tipo: "aviso" as const, obraId, contratoMarcoId: elegida.contratoMarcoId, asignacionId: esta.asignacionId, ...aviso };
  const avisado = await guardarAviso(async () => {
    for (const [para, empresaId] of [
      ["contratista", esta.contratistaId],
      ["mandante", obra.mandanteId],
    ] as const) {
      const clave = `porteria:${dia}:${esta.asignacionId}:${para}`;
      await db.aviso.upsert({ where: { clave }, update: { ...aviso, leidoEn: null }, create: { ...comun, clave, paraEmpresaId: empresaId } });
    }
  });
  const respuesta = responder.noAutorizado(esta.nombre, contratista, motivo, avisado, decision.porque);
  const { id } = await db.consultaPorteria.create({ data: { ...base, resultado: "no_autorizado", motivo: MOTIVO[motivo], respuesta } });
  await dejarEvento(obra, elegida.contratoMarcoId, esta.asignacionId, { entro: false, motivo: MOTIVO[motivo], hora, dia });
  return { id, resultado: "no_autorizado", respuesta, titulo: esta.nombre, motivo: `No entra: ${MOTIVO[motivo]}${decision.porque ? ` porque ${decision.porque}` : ""}.`, hora };
}

/** Guarda un aviso; si falla, la portería no dice que avisó. */
async function guardarAviso(guardar: () => Promise<unknown>): Promise<boolean> {
  try {
    await guardar();
    return true;
  } catch (error) {
    console.error("No se pudo guardar el aviso de portería:", error instanceof Error ? error.message : error);
    return false;
  }
}

/** La clave del caso que abre el agente cuando alguien no pudo entrar. */
export const claveDelCaso = (asignacionId: string) => `ingreso_impedido:${asignacionId}`;

function dejarEvento(
  obra: { id: string; mandanteId: string },
  contratoMarcoId: string,
  asignacionId: string,
  { entro, motivo, hora, dia }: { entro: boolean; motivo: string; hora: string; dia: string },
) {
  return encolar(db, {
    tipo: "intento_de_ingreso",
    obraId: obra.id,
    porCuentaDe: { rol: "mandante", empresaId: obra.mandanteId },
    contratoMarcoId,
    asignacionId,
    entro,
    motivo,
    hora,
    fecha: dia,
  });
}

/** «Pinturas Soto SpA» se dice «Pinturas Soto». */
function nombreCorto(razonSocial: string): string {
  return razonSocial.replace(/[\s,]+(SpA|S\.?A\.?|Ltda\.?|Limitada|EIRL)\.?$/i, "").trim();
}

function sinPersona(reconocido: Exclude<ReturnType<typeof reconocer>, { tipo: "una" }>) {
  switch (reconocido.tipo) {
    case "varias":
      return {
        resultado: "ambiguo" as const,
        respuesta: responder.varias(reconocido.personas.length, reconocido.personas.map((p) => nombreCorto(p.contratista))),
        titulo: "Hay más de una persona con ese nombre",
        motivo: "Pídele el RUT.",
      };
    case "ninguna":
      return reconocido.rut
        ? { resultado: "no_registrado" as const, respuesta: responder.noRegistrado(), titulo: "No está registrado en esta obra", motivo: "No entra. Se avisó al administrador." }
        : { resultado: "no_encontrado" as const, respuesta: responder.noEncontrado(), titulo: "No lo encuentro por el nombre", motivo: "Pídele el RUT." };
    case "rut_no_valido":
      return { resultado: "no_encontrado" as const, respuesta: responder.rutNoValido(), titulo: "Ese RUT no es válido", motivo: "Revisa el dígito verificador." };
    case "sin_datos":
      return { resultado: "no_encontrado" as const, respuesta: responder.sinDatos(), titulo: "No se entendió el nombre", motivo: "Repite nombre y apellido, o el RUT." };
  }
}

/** La lista de la portería de hoy: quién preguntó por quién y qué se respondió. */
export async function registroDeHoy(quien: Usuario, obraId: string, ahora: Date = new Date()) {
  const obra = await obraDePorteria(quien, obraId);
  if (!obra) return [];
  const filas = await db.consultaPorteria.findMany({
    where: { obraId, fecha: comoFecha(fechaEnChile(ahora)) },
    orderBy: { creadaEn: "desc" },
    take: 100,
    select: { id: true, creadaEn: true, nombre: true, resultado: true, motivo: true, entro: true, rut: true },
  });
  return filas.map((f) => ({
    id: f.id,
    hora: horaEnChile(f.creadaEn),
    nombre: f.nombre ?? (f.rut ? "RUT sin registro en la obra" : "No se supo quién era"),
    resultado: f.resultado as Resultado,
    motivo: f.motivo,
    entro: f.entro,
  }));
}
export type FilaDePorteria = Awaited<ReturnType<typeof registroDeHoy>>[number];

/** Lo que respondió la voz en una consulta, si quien pide la puede ver. Para generar el audio. */
export async function respuestaDeConsulta(quien: Usuario, consultaId: string): Promise<string | null> {
  if (!puede(quien, "consultar_porteria")) return null;
  const obras = await obrasDePorteria(quien);
  const consulta = await db.consultaPorteria.findFirst({
    where: { id: consultaId, obraId: { in: obras.map((o) => o.id) } },
    select: { respuesta: true },
  });
  return consulta?.respuesta ?? null;
}

/** Nombres de la gente y de las empresas de la obra: ayudan a la transcripción a escribirlos bien. */
export async function terminosDeLaObra(quien: Usuario, obraId: string): Promise<string[]> {
  if (!(await obraDePorteria(quien, obraId))) return [];
  const asignaciones = await db.asignacion.findMany({
    where: { AND: [alcance(quien).asignaciones, { contratoMarco: { obraId } }] },
    select: { trabajador: { select: { nombre: true } }, contratoMarco: { select: { contratista: { select: { razonSocial: true } } } } },
  });
  const empresas = asignaciones.map((a) => nombreCorto(a.contratoMarco.contratista.razonSocial));
  return [...new Set([...empresas, ...asignaciones.map((a) => a.trabajador.nombre)])];
}
