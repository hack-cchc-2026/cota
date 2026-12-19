import { justificadas } from '../lib/ausencias'
import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import {
  cubre,
  fechaEnChile,
  fechaLarga,
  hastaCuandoFalta,
  horaEnChile,
  limiteDelMes,
  mesAnterior,
  nombreDelMes,
  novedadesDesde,
  recordarMesDesde,
  siguienteHabil,
  sumarDias,
  type Novedad,
} from '../lib/reglas'
import { enviar, type PlazoVencido } from './avisos'
import { calendarioDe, calendarioOSupuesto, hayAsistencia, hayFicha, marcosQueTrabajan, obrasConGente } from './calendario'
import { alcanceDe, type Contexto } from './contexto'
import { comoFecha } from './dia'
import { ausentesDelMes, papelesPendientes } from './mes'

// Lo que el agente hace por su cuenta según agente/instrucciones/14-iniciativas.md, además de lo que
// ya revisa reloj.ts. Todo se decide y se escribe en código: son avisos con datos contados.

type Vencido = { evento: EventoNuevo; clave: string }

const horaDe = (ahora: Date) => Number(horaEnChile(ahora).split(':')[0])
const enLinea = (nombres: string[]) =>
  nombres.length < 2 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`

const deLaObra = (obra: { id: string; mandanteId: string }, fecha: string) => ({
  tipo: 'plazo_vencido' as const,
  obraId: obra.id,
  porCuentaDe: { rol: 'mandante' as const, empresaId: obra.mandanteId },
  contratoMarcoId: null,
  asignacionId: null,
  fecha,
})

async function comprobarObra(evento: PlazoVencido) {
  const suya = await db.obra.count({ where: { AND: [{ id: evento.obraId }, alcanceDe(evento).obras] } })
  if (suya === 0) throw new Error('La obra no existe o no es de esta constructora.')
}

// ───────── Día 5: recordar el F30-1 y las planillas ─────────

const RECORDAR_MES_A_LAS = 9
const DEL_CIERRE = ['planilla_cotizaciones', 'planilla_pago', 'otro'] as const

/** Las marcas de la gente de este contratista en un mes. */
const marcasDe = (contratoMarcoId: string, periodo: string, siguiente: string) => ({
  asignacion: { contratoMarcoId },
  enAsistencia: true,
  fecha: { gte: comoFecha(`${periodo}-01`), lt: comoFecha(`${siguiente}-01`) },
})

async function llegaronPapelesDelMes(contratoMarcoId: string, periodo: string): Promise<boolean> {
  const [papeles, enCola] = await Promise.all([
    db.documento.count({
      where: {
        contratoMarcoId,
        asignacionId: null,
        tipo: { in: [...DEL_CIERRE] },
        fecha: comoFecha(`${periodo}-01`),
      },
    }),
    db.evento.count({
      where: {
        tipo: 'cierre_de_mes_recibido',
        estado: { not: 'fallido' },
        AND: [
          { datos: { path: ['contratoMarcoId'], equals: contratoMarcoId } },
          { datos: { path: ['periodo'], equals: periodo } },
        ],
      },
    }),
  ])
  return papeles + enCola > 0
}

/**
 * Desde el día 5, o el hábil que sigue, a quien tuvo gente el mes anterior y no ha subido nada. Cuenta
 * también la que no marcó porque estaba con ausencia justificada: sigue siendo su gente.
 */
export async function recordatoriosDelMes(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hoy = fechaEnChile(ahora)
  const periodo = mesAnterior(hoy)
  if (horaDe(ahora) < RECORDAR_MES_A_LAS || siguienteHabil(hoy) !== hoy) return []
  if (hoy < recordarMesDesde(periodo) || hoy > limiteDelMes(periodo)) return []
  const marcos = await db.contratoMarco.findMany({ where: { obraId }, include: { obra: true } })
  const vencidos: Vencido[] = []
  for (const { id, obra } of marcos) {
    const marcas = await db.registroDia.count({ where: marcasDe(id, periodo, hoy.slice(0, 7)) })
    if (marcas === 0 && (await ausentesDelMes(id, periodo)).length === 0) continue
    if (await llegaronPapelesDelMes(id, periodo)) continue
    vencidos.push({
      clave: `recordar_mes:${id}:${periodo}`,
      evento: { ...deLaObra(obra, hoy), plazo: 'papeles_del_mes', contratoMarcoId: id },
    })
  }
  return vencidos
}

// Si el reloj estuvo detenido justo el día 11, todavía alcanza.
export const DIAS_PARA_CERRAR = 7

/**
 * Pasó el día 10 y faltan papeles de un mes en que nadie marcó porque su gente estaba ausente. El cierre
 * del mes no corre, porque no hay días que cruzar: se le avisa a la constructora y no se propone retener.
 */
export async function mesesSinPapeles(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hoy = fechaEnChile(ahora)
  const periodo = mesAnterior(hoy)
  const limite = limiteDelMes(periodo)
  if (horaDe(ahora) < RECORDAR_MES_A_LAS || siguienteHabil(hoy) !== hoy) return []
  if (hoy <= limite || hoy > sumarDias(limite, DIAS_PARA_CERRAR)) return []
  const marcos = await db.contratoMarco.findMany({ where: { obraId }, include: { obra: true } })
  const vencidos: Vencido[] = []
  for (const { id, obra } of marcos) {
    const marcas = await db.registroDia.count({ where: marcasDe(id, periodo, hoy.slice(0, 7)) })
    if (marcas > 0 || (await ausentesDelMes(id, periodo)).length === 0) continue
    if (!(await papelesPendientes(id, periodo))?.length) continue
    vencidos.push({
      clave: `mes_sin_papeles:${id}:${periodo}`,
      evento: { ...deLaObra(obra, hoy), plazo: 'papeles_del_mes', contratoMarcoId: id },
    })
  }
  return vencidos
}

async function avisarMesSinPapeles({ marco }: Contexto, evento: PlazoVencido, periodo: string) {
  const faltan = await papelesPendientes(marco.id, periodo)
  // Llegaron mientras tanto.
  if (!faltan?.length) return
  const ausentes = await ausentesDelMes(marco.id, periodo)
  const mes = nombreDelMes(periodo)
  const gente = ausentes.length === 1 ? '1 persona suya tuvo' : `${ausentes.length} personas suyas tuvieron`
  await enviar(evento, 'escalamiento', {
    para: marco.obra.mandanteId,
    contratoMarcoId: marco.id,
    asunto: `${marco.contratista.razonSocial} no ha completado los papeles de ${mes}`,
    texto: [
      `El plazo venció el ${fechaLarga(limiteDelMes(periodo))} y en ${marco.obra.nombre} queda esto pendiente:`,
      ...faltan.map((f) => `- ${f}`),
      '',
      `Ese mes nadie de ${marco.contratista.razonSocial} marcó asistencia y ${gente} una ausencia justificada, así que no propongo retener nada. Pídale que los suba para cerrar el mes.${
        ausentes.every((a) => a.todoElMes) ? '' : ' Si alguien sí vino, falta cargar la asistencia de esos días.'
      }`,
    ].join('\n'),
  })
}

const conMarcas = (personas: number) =>
  personas === 1
    ? 'marcó asistencia 1 persona suya: tiene que aparecer con sus días completos'
    : `marcaron asistencia ${personas} personas suyas: tienen que aparecer todas, con sus días completos`
const sinMarcas = (ausentes: number) =>
  `no hay asistencia de su gente y ${ausentes === 1 ? '1 persona tuvo' : `${ausentes} personas tuvieron`} una ausencia justificada: suba los papeles igual, para cerrar el mes`

export async function recordarPapelesDelMes(contexto: Contexto, evento: PlazoVencido) {
  const periodo = mesAnterior(evento.fecha)
  if (evento.fecha > limiteDelMes(periodo)) return avisarMesSinPapeles(contexto, evento, periodo)
  const { marco } = contexto
  // Llegaron mientras tanto.
  if (await llegaronPapelesDelMes(marco.id, periodo)) return
  const personas = await db.registroDia.groupBy({
    by: ['rut'],
    where: marcasDe(marco.id, periodo, evento.fecha.slice(0, 7)),
  })
  const mes = nombreDelMes(periodo)
  const gente = personas.length === 0 ? sinMarcas((await ausentesDelMes(marco.id, periodo)).length) : conMarcas(personas.length)
  await enviar(evento, 'recordatorio', {
    para: marco.contratistaId,
    contratoMarcoId: marco.id,
    asunto: `Papeles de ${mes} de ${marco.obra.nombre}`,
    texto: `Hola. Recuerde subir el F30-1 y las planillas de cotizaciones de ${mes} de ${marco.obra.nombre}. El plazo es el ${fechaLarga(limiteDelMes(periodo))}. Ese mes ${gente}.`,
  })
}

// ───────── 18:00: el cierre del día ─────────

const CIERRE_A_LAS = 18
const MAXIMO_POR_LISTA = 5

/** A las 18:00 de cada día de trabajo, un resumen para el administrador de cada obra con gente. */
export async function cierresDelDia(ahora: Date, obraId?: string): Promise<Vencido[]> {
  if (horaDe(ahora) < CIERRE_A_LAS) return []
  const hoy = fechaEnChile(ahora)
  const vencidos: Vencido[] = []
  for (const obra of await obrasConGente(obraId)) {
    if ((await marcosQueTrabajan(obra.contratosMarco, hoy)).length === 0) continue
    vencidos.push({
      clave: `cierre_del_dia:${obra.id}:${hoy}`,
      evento: { ...deLaObra(obra, hoy), plazo: 'cierre_del_dia' },
    })
  }
  return vencidos
}

function seccion(titulo: string, lineas: string[]): string[] {
  if (lineas.length === 0) return []
  const demas = lineas.length - MAXIMO_POR_LISTA
  const cortas = demas > 0 ? [...lineas.slice(0, MAXIMO_POR_LISTA), `Y ${demas} más.`] : lineas
  return [`${titulo}:\n${cortas.map((l) => `- ${l}`).join('\n')}`]
}

/** «Pinturas Soto: entraron 5 de 6 habilitados. No marcó Mario Rojas.» */
async function quienesEntraron(marco: { id: string; contratista: { razonSocial: string } }, marcaron: Set<string>, fecha: string) {
  const habilitados = await db.asignacion.findMany({
    where: { contratoMarcoId: marco.id, ingreso: 'aprobado' },
    include: { trabajador: true },
    orderBy: { trabajador: { nombre: 'asc' } },
  })
  const faltaron = habilitados.filter((a) => !marcaron.has(a.id))
  // De estas se dice que no venían y hasta cuándo, nunca por qué.
  const todas = await justificadas({ asignacion: { contratoMarcoId: marco.id } })
  const avisadas = todas.filter((a) => cubre(a, fecha))
  const calendario = await calendarioOSupuesto(marco.id)
  const conAviso = faltaron.flatMap((f) => {
    const suya = avisadas.find((a) => a.asignacionId === f.id)
    const suyas = todas.filter((a) => a.asignacionId === f.id)
    return suya ? [`${f.trabajador.nombre} (hasta el ${fechaLarga(hastaCuandoFalta(suya, suyas, calendario))})`] : []
  })
  const ausentes = faltaron.filter((f) => !avisadas.some((a) => a.asignacionId === f.id)).map((a) => a.trabajador.nombre)
  const presentes = habilitados.length - faltaron.length
  const base = `${marco.contratista.razonSocial}: ${presentes === 1 ? 'entró' : 'entraron'} ${presentes} de ${habilitados.length} ${habilitados.length === 1 ? 'habilitado' : 'habilitados'}.`
  const justificados = conAviso.length > 0 ? ` Con ausencia justificada: ${enLinea(conAviso.slice(0, MAXIMO_POR_LISTA))}${conAviso.length > MAXIMO_POR_LISTA ? ` y ${conAviso.length - MAXIMO_POR_LISTA} más` : ''}.` : ''
  if (ausentes.length === 0) return `${base}${justificados}`
  if (ausentes.length > MAXIMO_POR_LISTA) return `${base} No marcaron ${ausentes.length} personas.${justificados}`
  return `${base} No ${ausentes.length === 1 ? 'marcó' : 'marcaron'} ${enLinea(ausentes)}.${justificados}`
}

/** Lo que pasó en la portería: cuántos entraron y quién llegó y no pudo entrar en todo el día. */
async function enLaPorteria(obraId: string, fecha: string) {
  const consultas = await db.consultaPorteria.findMany({
    where: { obraId, fecha: comoFecha(fecha), asignacionId: { not: null } },
    orderBy: { creadaEn: 'asc' },
  })
  const entraron = new Set(consultas.filter((c) => c.entro).map((c) => c.asignacionId))
  const impedidos = new Map(
    consultas
      .filter((c) => c.resultado === 'no_autorizado' && !entraron.has(c.asignacionId))
      .map((c) => [c.asignacionId, `${c.nombre}: ${c.motivo.replace(/\.$/, '')}.`]),
  )
  return { entraron: entraron.size, impedidos: [...impedidos.values()] }
}

export async function resumirElDia(evento: PlazoVencido) {
  await comprobarObra(evento)
  const { fecha, obraId } = evento
  const [obra] = await obrasConGente(obraId)
  if (!obra) return
  const [marcos, asistencia, registros, hallazgos, casosAbiertos, porteria] = await Promise.all([
    marcosQueTrabajan(obra.contratosMarco, fecha),
    hayAsistencia(obraId, fecha),
    db.registroDia.findMany({
      where: { obraId, fecha: comoFecha(fecha), enAsistencia: true },
      include: { asignacion: true },
      orderBy: { nombre: 'asc' },
    }),
    db.hallazgo.findMany({
      where: {
        obraId,
        estado: 'abierto',
        // De quien entró sin estar habilitado se habla aparte.
        regla: { not: 'no_habilitado' },
        registroDia: { fecha: comoFecha(fecha) },
      },
      orderBy: { creadoEn: 'asc' },
    }),
    db.caso.count({ where: { AND: [alcanceDe(evento).casos, { obraId, estado: { not: 'cerrado' } }] } }),
    enLaPorteria(obraId, fecha),
  ])

  const marcaron = new Set(registros.flatMap((r) => (r.asignacionId ? [r.asignacionId] : [])))
  const entraron: string[] = []
  const segunPorteria =
    porteria.entraron > 0
      ? `La portería anotó ${porteria.entraron === 1 ? '1 entrada' : `${porteria.entraron} entradas`}, pero no reemplaza la asistencia.`
      : 'Sin ella no puedo decir quién entró.'
  const faltan = asistencia ? [] : [`La asistencia de hoy. ${segunPorteria}`]
  for (const marco of marcos) {
    if (!(await hayFicha(marco.id, fecha))) faltan.push(`La ficha de hoy de ${marco.contratista.razonSocial}.`)
    if (asistencia) entraron.push(await quienesEntraron(marco, marcaron, fecha))
  }
  const sinHabilitar = registros
    .filter((r) => r.asignacion?.ingreso !== 'aprobado')
    .map((r) => `${r.nombre}${r.horaEntrada ? `, entrada a las ${r.horaEntrada}` : ''}.`)

  const pendientes = [
    ...seccion('Entraron sin estar habilitados', sinHabilitar),
    ...seccion('Llegaron a la portería y no pudieron entrar', porteria.impedidos),
    ...seccion('Falta', faltan),
    ...seccion('Sigue sin aclararse', hallazgos.map((h) => h.descripcion)),
    ...(casosAbiertos > 0 ? [`Casos abiertos en la obra: ${casosAbiertos}.`] : []),
  ]
  await enviar(evento, 'aviso', {
    para: obra.mandanteId,
    asunto: `Cierre del ${fechaLarga(fecha)} en ${obra.nombre}`,
    texto: [
      ...seccion('Quién entró', entraron),
      ...(pendientes.length > 0 ? pendientes : ['No queda nada pendiente.']),
    ].join('\n\n'),
  })
}

// ───────── El día de trabajo antes de un feriado o de un cambio ─────────

const CALENDARIO_A_LAS = 12

async function novedadesDeLaObra(obraId: string | undefined, hoy: string) {
  const conNovedades = []
  for (const obra of await obrasConGente(obraId)) {
    const porMarco = []
    for (const marco of obra.contratosMarco) {
      const calendario = await calendarioDe(marco.id)
      const novedades = calendario ? novedadesDesde(hoy, calendario) : []
      if (novedades.length > 0) porMarco.push({ marco, novedades })
    }
    if (porMarco.length > 0) conNovedades.push({ obra, porMarco })
  }
  return conNovedades
}

/** Al mediodía del último día de trabajo antes de un feriado o de un cambio acordado. */
export async function avisosDeCalendario(ahora: Date, obraId?: string): Promise<Vencido[]> {
  if (horaDe(ahora) < CALENDARIO_A_LAS) return []
  const hoy = fechaEnChile(ahora)
  return (await novedadesDeLaObra(obraId, hoy)).map(({ obra }) => ({
    clave: `calendario:${obra.id}:${hoy}`,
    evento: { ...deLaObra(obra, hoy), plazo: 'calendario' as const },
  }))
}

function contarNovedad({ fecha, que, desde, hasta }: Novedad): string {
  const dia = `El ${fechaLarga(fecha)}`
  const horas = desde && hasta ? ` de ${desde} a ${hasta}` : hasta ? ` hasta las ${hasta}` : desde ? ` desde las ${desde}` : ''
  switch (que) {
    case 'feriado':
      return `${dia} es feriado: no se espera asistencia ni ficha.`
    case 'no_se_trabaja':
      return `${dia} no se trabaja, por el acuerdo confirmado. No se espera asistencia ni ficha.`
    case 'jornada_corta':
      return `${dia} se trabaja${horas || ' en jornada corta'}, por el acuerdo confirmado. Se marca asistencia y se envía la ficha.`
    case 'se_recupera':
      return `${dia} se trabaja${horas}, por el acuerdo confirmado. Se marca asistencia y se envía la ficha como un día normal.`
  }
}

export async function avisarCalendario(evento: PlazoVencido) {
  await comprobarObra(evento)
  const [suya] = await novedadesDeLaObra(evento.obraId, evento.fecha)
  if (!suya) return
  const { obra, porMarco } = suya
  const asunto = `Próximos días en ${obra.nombre}`
  const textos = porMarco.map(({ marco, novedades }) => ({
    marco,
    texto: novedades.map((n) => `- ${contarNovedad(n)}`).join('\n'),
  }))
  for (const { marco, texto } of textos) {
    await enviar(evento, 'recordatorio', {
      para: marco.contratistaId,
      contratoMarcoId: marco.id,
      asunto,
      texto: `Hola. Recordatorio del calendario de ${obra.nombre}:\n${texto}\n\nAvísele a su gente.`,
    })
  }
  // Si a todos les cambia lo mismo, al administrador se le dice una vez.
  const paraTodos = new Set(textos.map((t) => t.texto)).size === 1 && porMarco.length === obra.contratosMarco.length
  const detalle = paraTodos
    ? textos[0]!.texto
    : textos.map((t) => `${t.marco.contratista.razonSocial}:\n${t.texto}`).join('\n\n')
  await enviar(evento, 'recordatorio', {
    para: obra.mandanteId,
    asunto,
    texto: `Recordatorio del calendario de ${obra.nombre}:\n${detalle}\n\nYa se lo recordé a ${enLinea(textos.map((t) => t.marco.contratista.razonSocial))}.`,
  })
}

// ───────── Quince minutos: un urgente que nadie abrió ─────────

const MINUTOS_SIN_LEER = 15

/** Los avisos de hoy al administrador sobre alguien sin habilitar, que siguen sin abrirse. */
async function urgentesSinLeer(donde: { obraId?: string; id?: string }, hoy: string) {
  const avisos = await db.aviso.findMany({
    where: {
      ...donde,
      leidoEn: null,
      paraEmpresa: { tipo: 'mandante' },
      evento: {
        tipo: { in: ['asistencia_recibida', 'ficha_diaria_recibida'] },
        datos: { path: ['fecha'], equals: hoy },
      },
    },
    include: {
      obra: true,
      evento: {
        include: { hallazgos: { where: { regla: 'no_habilitado', estado: 'abierto' }, orderBy: { creadoEn: 'asc' } } },
      },
    },
    orderBy: { creadoEn: 'asc' },
  })
  return avisos.flatMap((aviso) => {
    // De quien no está registrado con nadie no hay hallazgo: sus datos van en el propio aviso.
    const personas = aviso.clave?.endsWith(':sin-contratista')
      ? aviso.texto.split('\n').filter((l) => l.startsWith('- ')).map((l) => `${l.slice(2)}.`)
      : (aviso.evento?.hallazgos ?? [])
          .filter((h) => h.contratoMarcoId === aviso.contratoMarcoId)
          .map((h) => h.descripcion)
    return personas.length > 0 ? [{ aviso, personas }] : []
  })
}

/** A los 15 minutos sin que nadie lo abra, se insiste una sola vez. */
export async function urgentesPorInsistir(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hoy = fechaEnChile(ahora)
  const limite = new Date(ahora.getTime() - MINUTOS_SIN_LEER * 60_000)
  const porClave = new Map<string, Vencido>()
  for (const { aviso } of await urgentesSinLeer({ obraId }, hoy)) {
    // Dos mensajes del mismo cruce son un solo urgente.
    const clave = `urgente_sin_leer:${aviso.eventoId}:${aviso.contratoMarcoId ?? 'obra'}`
    if (aviso.creadoEn > limite || porClave.has(clave)) continue
    porClave.set(clave, {
      clave,
      evento: {
        ...deLaObra(aviso.obra, hoy),
        plazo: 'urgente_sin_leer',
        contratoMarcoId: aviso.contratoMarcoId,
        avisoId: aviso.id,
      },
    })
  }
  return [...porClave.values()]
}

export async function insistirUrgente(evento: PlazoVencido, avisoId: string) {
  await comprobarObra(evento)
  const [urgente] = await urgentesSinLeer({ obraId: evento.obraId, id: avisoId }, evento.fecha)
  // Lo abrieron o se aclaró mientras tanto.
  if (!urgente) return
  const { aviso, personas } = urgente
  await enviar(evento, 'recordatorio', {
    para: aviso.obra.mandanteId,
    contratoMarcoId: aviso.contratoMarcoId ?? undefined,
    asunto: `URGENTE: hay gente sin habilitar en ${aviso.obra.nombre}`,
    texto: `URGENTE. Le avisé a las ${horaEnChile(aviso.creadoEn)} y nadie ha abierto el mensaje:\n${personas.map((p) => `- ${p}`).join('\n')}\n\nUsted decide si ${personas.length === 1 ? 'sigue' : 'siguen'} en la obra.`,
  })
}
