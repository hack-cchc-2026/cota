import { db } from '../lib/db'
import type {
  CriterioAplicado,
  EstadoCaso,
  Evidencia,
  PropuestaDelCaso,
  SiNadieResponde,
  TextosDelCaso,
  TipoCaso,
} from '../lib/tipos'
import type { Prisma } from '../prisma/generated/client'
import type { Contexto } from './contexto'

// Un caso se guarda por su clave: el mismo problema visto otra mañana actualiza el caso que ya
// existe y le suma un paso, no abre otro.

/** Un paso del caso. Con `soloPara`, lo lee solo ese lado. */
export type PasoNuevo = string | { texto: string; soloPara: 'mandante' | 'contratista' }

export type CasoNuevo = {
  clave: string
  tipo: TipoCaso
  asignacionId: string | null
  titulo: string
  quePasa: string
  consecuencia: string
  propuesta: PropuestaDelCaso | null
  siNadieResponde: SiNadieResponde | null
  textos: TextosDelCaso
  evidencias: Evidencia[]
  criterioAplicado: CriterioAplicado | null
  /** Lo que hizo el agente en esta ejecución, en primera persona. */
  pasos: PasoNuevo[]
}

export function estadoInicial(caso: Pick<CasoNuevo, 'propuesta'>): EstadoCaso {
  if (!caso.propuesta || caso.propuesta.accion === 'no_hacer_nada') return 'abierto'
  const { accion } = caso.propuesta
  return ['enviar_a_firma', 'confirmar_acuerdo', 'aceptar_contrapropuesta', 'suspender_ingreso', 'levantar_suspension'].includes(accion) ? 'esperando_aprobacion' : 'esperando_respuesta'
}

/** Guarda o actualiza el caso y sus pasos. Un evento reintentado no repite pasos. */
export async function guardarCaso(contexto: Contexto, caso: CasoNuevo) {
  const { evento, marco } = contexto
  const datos = {
    tipo: caso.tipo,
    titulo: caso.titulo,
    quePasa: caso.quePasa,
    consecuencia: caso.consecuencia,
    propuesta: (caso.propuesta ?? undefined) as Prisma.InputJsonValue | undefined,
    plazo: caso.siNadieResponde ? new Date(`${caso.siNadieResponde.fechaLimite}T00:00:00Z`) : null,
    siguientePaso: caso.siNadieResponde?.siguientePaso ?? null,
    textoAdministrativo: caso.textos.administrativo,
    textoContratista: caso.textos.contratista,
    textoTrabajador: caso.textos.trabajador,
    evidencias: caso.evidencias as Prisma.InputJsonValue,
    criterioAplicado: (caso.criterioAplicado ?? undefined) as Prisma.InputJsonValue | undefined,
  }
  const guardado = await db.caso.upsert({
    where: { clave: caso.clave },
    update: { ...datos, estado: estadoInicial(caso) },
    create: {
      ...datos,
      clave: caso.clave,
      estado: estadoInicial(caso),
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      asignacionId: caso.asignacionId,
      eventoId: evento.id,
    },
  })
  await anotarPasos(contexto, guardado.id, caso.pasos)
  return guardado
}

export async function anotarPasos(contexto: Contexto, casoId: string, pasos: PasoNuevo[]) {
  for (const [i, paso] of pasos.entries()) {
    const { texto, soloPara } = typeof paso === 'string' ? { texto: paso, soloPara: null } : paso
    const clave = `${contexto.evento.id}:${casoId}:${i}`
    await db.pasoCaso.upsert({
      where: { clave },
      update: {},
      create: { casoId, texto, soloPara, clave, eventoId: contexto.evento.id },
    })
  }
}

/** Un caso cerrado no se reabre por la misma clave: si vuelve a pasar, es otra fecha y otra clave. */
export async function casoCerrado(clave: string): Promise<boolean> {
  const caso = await db.caso.findUnique({ where: { clave }, select: { estado: true } })
  return caso?.estado === 'cerrado'
}

/** Deja la propuesta que decide una persona, ligada al caso. Si ya hay una pendiente, es esa. */
export async function proponerDelCaso(
  contexto: Contexto,
  casoId: string,
  asignacionId: string | null,
  propuesta: PropuestaDelCaso,
) {
  const caso = await db.caso.findUniqueOrThrow({ where: { id: casoId } })
  if (caso.propuestaId) {
    const anterior = await db.propuesta.findUnique({ where: { id: caso.propuestaId } })
    if (anterior?.estado === 'pendiente') return anterior
  }
  const nueva = await db.propuesta.create({
    data: {
      tipo: 'envio_a_firma',
      obraId: contexto.marco.obraId,
      contratoMarcoId: contexto.marco.id,
      asignacionId,
      fundamento: propuesta.resumen,
      documentoId: propuesta.documentoId,
      eventoId: contexto.evento.id,
    },
  })
  await db.caso.update({ where: { id: casoId }, data: { propuestaId: nueva.id } })
  return nueva
}

/** Avisa a cada parte con su propio texto. La clave impide repetir el aviso si el evento se reintenta. */
export async function avisarDelCaso(
  contexto: Contexto,
  caso: { id: string; titulo: string; asignacionId: string | null },
  textos: TextosDelCaso,
  para: ('contratista' | 'trabajador')[],
) {
  const { evento, marco } = contexto
  const avisados: string[] = []
  const comun = {
    tipo: 'aviso' as const,
    obraId: marco.obraId,
    contratoMarcoId: marco.id,
    asignacionId: caso.asignacionId,
    eventoId: evento.id,
  }
  if (para.includes('contratista')) {
    const clave = `caso:${caso.id}:${evento.id}:contratista`
    await db.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        ...comun,
        clave,
        paraEmpresaId: marco.contratistaId,
        asunto: caso.titulo,
        texto: textos.contratista,
      },
    })
    avisados.push(marco.contratista.razonSocial)
  }
  const yaSabe =
    para.includes('trabajador') &&
    (await db.aviso.count({ where: { clave: { startsWith: `caso:${caso.id}:` }, paraTrabajadorId: { not: null } } })) > 0
  // Al trabajador se le cuenta una vez por caso: una propuesta rehecha o un reintento no le llegan de nuevo.
  if (para.includes('trabajador') && textos.trabajador && caso.asignacionId && !yaSabe) {
    const { trabajador } = await db.asignacion.findUniqueOrThrow({
      where: { id: caso.asignacionId },
      include: { trabajador: true },
    })
    const clave = `caso:${caso.id}:${evento.id}:trabajador`
    await db.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        ...comun,
        clave,
        paraTrabajadorId: trabajador.id,
        asunto: caso.titulo,
        texto: textos.trabajador,
      },
    })
    avisados.push(trabajador.nombre.split(' ')[0] ?? trabajador.nombre)
  }
  return avisados
}

/**
 * A quién se le recuerda un caso que espera: a la constructora si la propuesta es suya o si lo que
 * falta es aprobar un ingreso; si no, al contratista.
 */
export function quienResponde(caso: {
  estado: string
  tipo: string
  propuesta: unknown
  siguientePaso: string | null
  asignacion?: { ingreso: string; veredicto: string | null } | null
}): 'mandante' | 'contratista' {
  const decide = (caso.propuesta as { decide?: string } | null)?.decide
  if (caso.estado === 'esperando_aprobacion' && decide === 'mandante') return 'mandante'
  // Papeles en regla y el ingreso sin aprobar: lo que falta es de la constructora.
  if (caso.asignacion?.ingreso === 'pendiente' && caso.asignacion.veredicto === 'apto') return 'mandante'
  if (caso.tipo === 'ingreso_impedido' && caso.siguientePaso?.startsWith('Recordatorio al administrativo')) return 'mandante'
  return 'contratista'
}
