import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import {
  avisoDeVencimiento,
  fechaEnChile,
  fechaLarga,
  fechaConAno,
  horaEnChile,
  leerHorario,
  limiteDelMes,
  mesAnterior,
  pasoDelDia,
  reunirMarco,
  seTrabaja,
  sumarDias,
  type PasoDePlazo,
  type ResultadoDeReglas,
} from '../lib/reglas'
import type { Evento } from '../lib/tipos'
import { alcanceDe, type Contexto } from './contexto'
import { comoFecha } from './dia'
import { evaluar, revisarLegajo } from './evaluar'
import { marcoLeido } from './lecturas'
import { plazosSinRespuesta } from './plazos'
import { sonAntecedentes } from './resguardo'
import { resumenesSemanales } from './semana'

type Vencido = { evento: EventoNuevo; clave: string }

/**
 * Todo lo que el reloj tiene que despertar ahora, como eventos listos para la cola. Se llama cada
 * minuto: la clave impide dar dos veces el mismo paso.
 */
export async function plazosVencidos(ahora = new Date(), obraId?: string): Promise<Vencido[]> {
  const listas = await Promise.all([
    plazosSinRespuesta(ahora, obraId),
    delDia(ahora, obraId),
    papelesPorVencer(ahora, obraId),
    cierresDeMes(ahora, obraId),
    partesDeLaManana(ahora, obraId),
    resumenesSemanales(ahora, obraId),
  ])
  const todos = listas.flat()
  const yaEstan = await db.evento.findMany({
    where: { clave: { in: todos.map((v) => v.clave) } },
    select: { clave: true },
  })
  const claves = new Set(yaEstan.map((e) => e.clave))
  return todos.filter((v) => !claves.has(v.clave))
}

const obrasConGente = (obraId?: string) =>
  db.obra.findMany({
    where: { id: obraId },
    include: {
      mandante: true,
      contratosMarco: {
        where: { asignaciones: { some: { ingreso: 'aprobado' } } },
        include: { contratista: true },
      },
    },
  })

async function marcosQueTrabajan<M extends { id: string }>(marcos: M[], hoy: string): Promise<M[]> {
  const conTrabajo: M[] = []
  for (const marco of marcos) {
    const reglas = reunirMarco(await marcoLeido(marco.id))
    const valor = (campo: string) => reglas?.ficha.datos.find((d) => d.campo === campo)
    const horario = valor('horario_obra')
    const trabaja =
      horario !== undefined &&
      seTrabaja(hoy, {
        horario: leerHorario(horario.texto),
        desde: valor('fecha_inicio')?.valor,
        hasta: valor('fecha_termino')?.valor,
      })
    if (trabaja) conTrabajo.push(marco)
  }
  return conTrabajo
}

const PARTE_A_LAS = 8

/** A las 8:00 de cada día de trabajo, el parte de la mañana de cada obra con gente. */
async function partesDeLaManana(ahora: Date, obraId?: string): Promise<Vencido[]> {
  if (Number(horaEnChile(ahora).split(':')[0]) < PARTE_A_LAS) return []
  const hoy = fechaEnChile(ahora)
  const vencidos: Vencido[] = []
  for (const obra of await obrasConGente(obraId)) {
    if ((await marcosQueTrabajan(obra.contratosMarco, hoy)).length === 0) continue
    vencidos.push({
      clave: `parte:${obra.id}:${hoy}`,
      evento: {
        tipo: 'parte_de_la_manana',
        obraId: obra.id,
        porCuentaDe: { rol: 'mandante', empresaId: obra.mandanteId },
        fecha: hoy,
      },
    })
  }
  return vencidos
}

/** Si ya llegó la hoja del día, aunque todavía esté en la cola. */
async function hayAsistencia(obraId: string, hoy: string): Promise<boolean> {
  const [marcas, hojas, eventos] = await Promise.all([
    db.registroDia.count({ where: { obraId, fecha: comoFecha(hoy), enAsistencia: true } }),
    db.documento.count({ where: { obraId, tipo: 'asistencia', fecha: comoFecha(hoy) } }),
    db.evento.count({
      where: {
        obraId,
        tipo: 'asistencia_recibida',
        estado: { not: 'fallido' },
        datos: { path: ['fecha'], equals: hoy },
      },
    }),
  ])
  return marcas + hojas + eventos > 0
}

const hayFicha = async (contratoMarcoId: string, hoy: string) =>
  (await db.fichaDiaria.count({
    where: { contratoMarcoId, fecha: comoFecha(hoy), cerradaEn: { not: null } },
  })) > 0

/** A las 9:00 se recuerda y a las 10:00 se avisa al administrador, solo en días de trabajo. */
async function delDia(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const paso = pasoDelDia(ahora)
  if (!paso) return []
  const hoy = fechaEnChile(ahora)
  const vencidos: Vencido[] = []
  for (const obra of await obrasConGente(obraId)) {
    const conTrabajo = await marcosQueTrabajan(obra.contratosMarco, hoy)
    const comun = {
      tipo: 'plazo_vencido',
      obraId: obra.id,
      porCuentaDe: { rol: 'mandante', empresaId: obra.mandanteId },
      asignacionId: null,
      fecha: hoy,
      paso,
    } as const
    if (conTrabajo.length > 0 && !(await hayAsistencia(obra.id, hoy))) {
      vencidos.push({
        clave: `sin_asistencia:${obra.id}:${hoy}:${paso}`,
        evento: { ...comun, plazo: 'sin_asistencia', contratoMarcoId: null },
      })
    }
    for (const { id } of conTrabajo) {
      if (await hayFicha(id, hoy)) continue
      vencidos.push({
        clave: `sin_ficha:${id}:${hoy}:${paso}`,
        evento: { ...comun, plazo: 'sin_ficha', contratoMarcoId: id },
      })
    }
  }
  return vencidos
}

/** El examen de altura o el permiso de quien ya trabaja en la obra: 30 días antes, 7 y al vencer. */
async function papelesPorVencer(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hoy = fechaEnChile(ahora)
  const asignaciones = await db.asignacion.findMany({
    where: {
      ingreso: 'aprobado',
      contratoMarco: { obraId },
      documentos: {
        some: { origen: 'subido', lectura: { path: ['acredita', 'hasta'], string_starts_with: '2' } },
      },
    },
    include: {
      contratoMarco: { include: { obra: true } },
      documentos: { where: { origen: 'subido' }, orderBy: { creadoEn: 'desc' } },
    },
  })
  const vencidos: Vencido[] = []
  for (const { id, documentos, contratoMarco: marco } of asignaciones) {
    const reglas = reunirMarco(await marcoLeido(marco.id))
    // Si acaba de llegar un papel, primero se revisa.
    if (!reglas || documentos.some((d) => !d.lectura && !sonAntecedentes(d.nombre))) continue
    const { resultado } = revisarLegajo(reglas, documentos, hoy)
    for (const { documentoId, hasta } of resultado.vencimientos) {
      const faltan = avisoDeVencimiento(hasta, hoy)
      if (faltan === null) continue
      vencidos.push({
        clave: `papel_por_vencer:${id}:${documentoId}:${hasta}:${faltan}`,
        evento: {
          tipo: 'plazo_vencido',
          plazo: 'papel_por_vencer',
          obraId: marco.obraId,
          porCuentaDe: { rol: 'mandante', empresaId: marco.obra.mandanteId },
          contratoMarcoId: marco.id,
          asignacionId: id,
          fecha: hoy,
        },
      })
    }
  }
  return vencidos
}

// Si el reloj estuvo detenido justo el día 11, todavía alcanza.
const DIAS_PARA_CERRAR = 7

/** Al terminar el día 10 se cierra el mes anterior de quien tuvo gente trabajando. */
async function cierresDeMes(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hoy = fechaEnChile(ahora)
  const periodo = mesAnterior(hoy)
  const limite = limiteDelMes(periodo)
  if (hoy <= limite || hoy > sumarDias(limite, DIAS_PARA_CERRAR)) return []
  const marcos = await db.contratoMarco.findMany({
    where: {
      obraId,
      asignaciones: {
        some: {
          registrosDia: {
            some: {
              enAsistencia: true,
              fecha: { gte: comoFecha(`${periodo}-01`), lt: comoFecha(`${hoy.slice(0, 7)}-01`) },
            },
          },
        },
      },
    },
    include: { obra: true },
  })
  return marcos.map((marco) => ({
    clave: `cierre_de_mes:${marco.id}:${periodo}`,
    evento: {
      tipo: 'plazo_vencido',
      plazo: 'cierre_de_mes',
      obraId: marco.obraId,
      porCuentaDe: { rol: 'mandante', empresaId: marco.obra.mandanteId },
      contratoMarcoId: marco.id,
      asignacionId: null,
      fecha: hoy,
    },
  }))
}

type PlazoVencido = Extract<Evento, { tipo: 'plazo_vencido' }>
type Mensaje = { para: string; contratoMarcoId?: string; asignacionId?: string; asunto: string; texto: string }

async function enviar(evento: PlazoVencido, tipo: 'recordatorio' | 'escalamiento', mensaje: Mensaje) {
  const { para, ...resto } = mensaje
  const clave = `${evento.id}:${tipo}:${para}`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: { ...resto, clave, tipo, obraId: evento.obraId, eventoId: evento.id, paraEmpresaId: para },
  })
}

/** La hoja de asistencia es de toda la obra: se le pide a la constructora. */
export async function pedirAsistencia(evento: PlazoVencido, paso: PasoDePlazo) {
  const obra = await db.obra.findFirst({
    where: { AND: [{ id: evento.obraId }, alcanceDe(evento).obras] },
  })
  if (!obra) throw new Error('La obra no existe o no es de esta constructora.')
  // Llegó mientras tanto.
  if (await hayAsistencia(obra.id, evento.fecha)) return
  const dia = fechaLarga(evento.fecha)
  await (paso === 'recordar'
    ? enviar(evento, 'recordatorio', {
        para: obra.mandanteId,
        asunto: `Falta la asistencia de hoy en ${obra.nombre}`,
        texto: `Todavía no llega la asistencia del ${dia} de ${obra.nombre}. Súbala antes de las 10:00: el archivo del control biométrico o una foto del libro.`,
      })
    : enviar(evento, 'escalamiento', {
        para: obra.mandanteId,
        asunto: `No llegó la asistencia de ${obra.nombre}`,
        texto: `Son más de las 10:00 y no ha llegado la asistencia del ${dia} de ${obra.nombre}. Sin ella no se puede revisar si entró alguien que no está habilitado. Pídasela a quien la carga.`,
      }))
}

export async function pedirFicha({ marco }: Contexto, evento: PlazoVencido, paso: PasoDePlazo) {
  if (await hayFicha(marco.id, evento.fecha)) return
  const { obra, contratista } = marco
  const dia = fechaLarga(evento.fecha)
  await (paso === 'recordar'
    ? enviar(evento, 'recordatorio', {
        para: marco.contratistaId,
        contratoMarcoId: marco.id,
        asunto: `Falta su ficha de hoy en ${obra.nombre}`,
        texto: `Hola. Todavía no llega su ficha del ${dia} en ${obra.nombre}. Envíela antes de las 10:00: quién vino y en qué faena trabaja. Si a esa hora no está, le aviso al administrador de obra.`,
      })
    : enviar(evento, 'escalamiento', {
        para: obra.mandanteId,
        contratoMarcoId: marco.id,
        asunto: `${contratista.razonSocial} no ha enviado su ficha de hoy`,
        texto: `Son más de las 10:00 y ${contratista.razonSocial} no ha enviado su ficha del ${dia} en ${obra.nombre}. Sin ella no se puede comparar quién marcó asistencia con quién declaró el contratista.`,
      }))
}

/**
 * Avisa de los papeles que van a vencer. Devuelve los que ya vencieron: con esos hay que revisar
 * otra vez al trabajador.
 */
export async function avisarVencimientos(
  contexto: Contexto,
  evento: PlazoVencido,
  asignacionId: string,
): Promise<ResultadoDeReglas['vencimientos']> {
  const { marco } = contexto
  const { resultado } = await evaluar(contexto, asignacionId)
  const { trabajador } = await db.asignacion.findUniqueOrThrow({
    where: { id: asignacionId },
    include: { trabajador: true },
  })
  const tocan = resultado.vencimientos.filter((v) => avisoDeVencimiento(v.hasta, evento.fecha) !== null)
  // Desde diez días antes lo lleva el parte de la mañana: si ya abrió el caso, no se escribe dos veces.
  const claveDelCaso = (v: (typeof tocan)[number]) => `papel_por_vencer:${asignacionId}:${v.documentoId}:${v.hasta}`
  const conCaso = await db.caso.findMany({
    where: { clave: { in: tocan.map(claveDelCaso) } },
    select: { clave: true },
  })
  const porVencer = tocan.filter(
    (v) => v.hasta >= evento.fecha && !conCaso.some((c) => c.clave === claveDelCaso(v)),
  )
  if (porVencer.length > 0) {
    const lista = porVencer.map((v) => `el ${v.papel} vale hasta el ${fechaConAno(v.hasta)}`).join(' y ')
    await enviar(evento, 'recordatorio', {
      para: marco.contratistaId,
      contratoMarcoId: marco.id,
      asignacionId,
      asunto: `A ${trabajador.nombre} le vence un papel`,
      texto: `Hola. A ${trabajador.nombre}, en ${marco.obra.nombre}, se le acerca un vencimiento: ${lista}. Suba el papel renovado antes de ese día. Si vence, deja de estar habilitado para esta faena.`,
    })
  }
  return tocan.filter((v) => v.hasta < evento.fecha)
}

