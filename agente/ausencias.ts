import { ausenciasDe, diasQueVino, justificadas, type Ausencia } from '../lib/ausencias'
import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import { avisarSiSeRegularizo } from '../lib/mes/regularizar'
import {
  avisarAusenciaJustificada,
  avisarQueVino,
  diaDeRegreso,
  enHorario,
  fechaEnChile,
  hastaCuandoFalta,
  hastaSuContrato,
  horaEnChile,
  cubre,
  noVolvio,
  preguntarPorElRegreso,
  recordarFirma,
  recordarRegreso,
  sumarDias,
  tocaRecordarFirma,
  ultimoDiaDeTrabajo,
  type Calendario,
} from '../lib/reglas'
import type { PlazoVencido } from './avisos'
import { anotar } from './bucle'
import { calendarioOSupuesto, hayAsistencia, terminoDelContrato } from './calendario'
import type { Contexto } from './contexto'
import { comoFecha } from './dia'
import { aclararCotizado } from './mes'

// Lo que hace el agente con los permisos, vacaciones, faltas y licencias después de redactar el
// comprobante: avisa cuando quedan de acuerdo, recuerda lo que falta firmar y el regreso, y pregunta si
// alguien no vuelve. Siempre le pregunta al contratista, nunca al trabajador ausente. Sin el modelo.

type Vencido = { evento: EventoNuevo; clave: string }
type PlazoDeAusencia = Extract<PlazoVencido['plazo'], `ausencia_${string}`>

// A esta hora quien venía ya marcó.
const PREGUNTAR_A_LAS = 11
// Más atrás ya no queda nada que recordar: lo que siga abierto lo ve el contratista en su pantalla.
const DIAS_QUE_SE_SIGUEN = 60
// Entre que termina una ausencia y el primer día de trabajo puede haber un feriado largo, no más.
const DIAS_PARA_VOLVER = 31

export async function ausenciasPorMover(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const hora = Number(horaEnChile(ahora).split(':')[0])
  if (!enHorario(hora)) return []
  const hoy = fechaEnChile(ahora)
  const todas = (await ausenciasDe({ obraId })).filter((a) => a.hasta >= sumarDias(hoy, -DIAS_QUE_SE_SIGUEN))
  if (todas.length === 0) return []
  const marcos = await db.contratoMarco.findMany({
    where: { id: { in: todas.map((a) => a.contratoMarcoId) } },
    select: { id: true, contratistaId: true, obraId: true },
  })
  const asignaciones = await db.asignacion.findMany({
    where: { id: { in: todas.map((a) => a.asignacionId) } },
    select: { id: true, ingreso: true },
  })

  const vencidos: Vencido[] = []
  for (const marco of marcos) {
    const suyas = todas.filter((a) => a.contratoMarcoId === marco.id)
    const calendario = await calendarioOSupuesto(marco.id)
    const llegoLaAsistencia = hora >= PREGUNTAR_A_LAS && (await hayAsistencia(marco.obraId, hoy))
    for (const a of suyas) {
      const despertar = (plazo: PlazoDeAusencia, detalle = '') =>
        vencidos.push({
          clave: `${plazo}:${a.documentoId}${detalle}`,
          evento: {
            tipo: 'plazo_vencido',
            plazo,
            obraId: a.obraId,
            // Es entre el trabajador y su empleador.
            porCuentaDe: { rol: 'contratista', empresaId: marco.contratistaId },
            contratoMarcoId: marco.id,
            asignacionId: a.asignacionId,
            documentoId: a.documentoId,
            fecha: hoy,
          },
        })
      if (tocaRecordarFirma({ ...a, esperaDesde: a.desdeCuando }, ahora, hoy)) {
        // Una vez por espera, y otra cuando ya está encima.
        const encima = a.desde <= sumarDias(hoy, 1) ? ':encima' : ''
        despertar('ausencia_sin_firma', `:${a.estado}:${a.desdeCuando.toISOString()}${encima}`)
      }
      if (a.estado !== 'lista') continue
      // A quien ya no está en la obra no se le espera.
      if (asignaciones.find((x) => x.id === a.asignacionId)?.ingreso !== 'aprobado') continue
      if (cubre(a, hoy)) {
        // Marcó, o su propio empleador lo declaró en la ficha.
        if ((await diasQueVino(a.asignacionId, hoy, hoy)).length > 0) despertar('ausencia_con_marca')
      }
      // Solo interesa la que termina hoy o terminó hace poco.
      if (a.desde > hoy || a.hasta < sumarDias(hoy, -DIAS_PARA_VOLVER)) continue
      // Si su contrato termina antes, no hay regreso que recordar: eso lo lleva el caso de su contrato.
      const suCalendario = hastaSuContrato(calendario, await terminoDelContrato(a.asignacionId))
      const otras = suyas.filter((o) => o.asignacionId === a.asignacionId && o.estado === 'lista' && o.documentoId !== a.documentoId)
      const regreso = diaDeRegreso(a.hasta, suCalendario)
      const terminaHoy =
        regreso !== null &&
        avisaRegreso(a, otras, suCalendario) &&
        ultimoDiaDeTrabajo(a, suCalendario) === hoy &&
        hastaCuandoFalta(a, otras, suCalendario) === a.hasta
      const vuelveHoy = llegoLaAsistencia && regreso === hoy
      if ((!terminaHoy && !vuelveHoy) || (await yaHabiaVuelto(a, hoy))) continue
      if (terminaHoy) despertar('ausencia_por_terminar')
      if (vuelveHoy) {
        const vino = (await diasQueVino(a.asignacionId, hoy, hoy)).length > 0
        const otraAusencia = otras.some((o) => cubre(o, hoy))
        if (noVolvio(a, { hoy, calendario: suCalendario, llegoLaAsistencia, vino, otraAusencia })) despertar('ausencia_sin_regreso')
      }
    }
  }
  return vencidos
}

// De un solo día no hace falta recordar que vuelve mañana, salvo que venga pegado a otra ausencia. Una falta ya pasó.
const avisaRegreso = (a: Ausencia, otras: Ausencia[], calendario: Calendario) =>
  a.clase !== 'falta' && (a.dias > 1 || otras.some((o) => o.hasta < a.desde && hastaCuandoFalta(o, [a], calendario) === a.hasta))

/** Si volvió antes de tiempo: el último día de la ausencia en que se sabe quién vino, esa persona vino. */
async function yaHabiaVuelto(a: Ausencia, hoy: string): Promise<boolean> {
  const vinieron = await db.registroDia.findMany({
    where: {
      asignacion: { contratoMarcoId: a.contratoMarcoId },
      OR: [{ enAsistencia: true }, { enFicha: true }],
      fecha: { gte: comoFecha(a.desde), lte: comoFecha(a.hasta < hoy ? a.hasta : hoy) },
    },
    select: { asignacionId: true, fecha: true },
    orderBy: { fecha: 'desc' },
  })
  const ultimo = vinieron[0]?.fecha.getTime()
  return vinieron.some((r) => r.fecha.getTime() === ultimo && r.asignacionId === a.asignacionId)
}

/** Los días de esta ausencia en que la persona dice que sí trabajó (app/trabajador/acciones.ts). */
async function diasReclamados(a: Ausencia): Promise<string[]> {
  const prefijo = `dia-faltante:${a.asignacionId}:`
  const reclamos = await db.aviso.findMany({
    where: { clave: { startsWith: prefijo }, NOT: { clave: { endsWith: ':constancia' } } },
    select: { clave: true },
  })
  return reclamos.map((r) => r.clave!.slice(prefijo.length)).filter((dia) => cubre(a, dia)).sort()
}

/** Atiende un plazo de una ausencia. Si mientras tanto cambió, no dice nada. */
export async function atenderAusencia(contexto: Contexto, documentoId: string) {
  const { marco } = contexto
  const evento = contexto.evento as PlazoVencido
  const [a] = await ausenciasDe({ id: documentoId, asignacion: { contratoMarcoId: marco.id } })
  if (!a) return
  const calendario = hastaSuContrato(await calendarioOSupuesto(marco.id), await terminoDelContrato(a.asignacionId))
  const otras = (await justificadas({ asignacionId: a.asignacionId })).filter((o) => o.documentoId !== a.documentoId)
  const ultimoDia = hastaCuandoFalta(a, otras, calendario)
  const regreso = diaDeRegreso(ultimoDia, calendario)
  const { trabajadorId, ingreso } = await db.asignacion.findUniqueOrThrow({
    where: { id: a.asignacionId },
    select: { trabajadorId: true, ingreso: true },
  })
  const enviar = (
    para: { paraEmpresaId: string } | { paraTrabajadorId: string },
    tipo: 'aviso' | 'recordatorio',
    mensaje: { asunto: string; texto: string },
    // Con «ausencia:» la constructora no ve el aviso (lib/permisos): lleva la clase o el motivo.
    clave = `ausencia:${evento.id}:${Object.values(para)[0]}`,
  ) =>
    db.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        clave,
        tipo,
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: a.asignacionId,
        eventoId: evento.id,
        ...para,
        ...mensaje,
      },
    })
  const alContratista = { paraEmpresaId: marco.contratistaId }
  const alTrabajador = { paraTrabajadorId: trabajadorId }

  switch (evento.plazo) {
    case 'ausencia_acordada':
      if (a.estado !== 'lista') return
      // Si era lo último que frenaba un mes con plata retenida, queda pedida la propuesta de devolverla.
      for (const periodo of await aclararCotizado(a)) {
        await avisarSiSeRegularizo({ id: evento.id, tipo: 'cierre_de_mes_recibido', obraId: marco.obraId, datos: { contratoMarcoId: marco.id, periodo } })
      }
      await enviar(
        { paraEmpresaId: marco.obra.mandanteId },
        'aviso',
        avisarAusenciaJustificada(a, marco.contratista.razonSocial, regreso && regreso >= evento.fecha ? regreso : null, await diasReclamados(a)),
        `ausencia-justificada:${a.documentoId}`,
      )
      break
    case 'ausencia_sin_firma': {
      if (a.estado === 'lista') return
      const mensajes = recordarFirma(a, evento.fecha)
      await enviar(alContratista, 'recordatorio', mensajes.alContratista)
      if (mensajes.alTrabajador) await enviar(alTrabajador, 'recordatorio', mensajes.alTrabajador)
      break
    }
    case 'ausencia_por_terminar': {
      if (a.estado !== 'lista' || ingreso !== 'aprobado' || !regreso || ultimoDia !== a.hasta) return
      const mensajes = recordarRegreso(a, regreso)
      await enviar(alContratista, 'recordatorio', mensajes.alContratista)
      // A quien está con licencia no se le escribe.
      if (a.clase !== 'licencia') await enviar(alTrabajador, 'recordatorio', mensajes.alTrabajador)
      break
    }
    case 'ausencia_sin_regreso':
      if (ingreso !== 'aprobado' || otras.some((o) => cubre(o, evento.fecha))) return
      if ((await diasQueVino(a.asignacionId, evento.fecha, evento.fecha)).length > 0) return
      await enviar(alContratista, 'aviso', preguntarPorElRegreso(a))
      break
    case 'ausencia_con_marca': {
      const marcas = await db.registroDia.count({ where: { asignacionId: a.asignacionId, fecha: comoFecha(evento.fecha), enAsistencia: true } })
      await enviar(alContratista, 'aviso', avisarQueVino(a, evento.fecha, marcas > 0))
      break
    }
  }
  // La constructora lee la bitácora: aquí no va la clase ni el motivo.
  await anotar(contexto, 'seguir_ausencia', { asignacionId: a.asignacionId }, { plazo: evento.plazo, desde: a.desde, hasta: a.hasta })
}

/** Lo que las ausencias justificadas dicen de un término de contrato. De qué se trata cada una no sale de aquí. */
export async function ausenciasParaElTermino(asignacionId: string, hoy: string, fechaTermino: string) {
  const suyas = await justificadas({ asignacionId })
  const enCurso = suyas.filter((a) => a.hasta >= hoy && a.desde <= fechaTermino)
  const primera = enCurso.find((a) => a.clase === 'licencia') ?? enCurso[0]
  return {
    ausenciaEnCurso: primera ? { desde: primera.desde, hasta: primera.hasta, impide: primera.clase === 'licencia' } : null,
    diasYaJustificados: suyas
      .filter((a) => a.desde <= hoy && a.hasta >= sumarDias(hoy, -DIAS_QUE_SE_SIGUEN))
      .map(({ desde, hasta }) => ({ desde, hasta })),
  }
}

/** Por qué se cerró un caso de ausencias: la persona volvió, o sus días quedaron justificados. */
export async function cierreDeAusencias(asignacionId: string, clave: string, nombre: string, hoy: string): Promise<string | undefined> {
  const desde = clave.split(':').at(-1) ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || (await diasQueVino(asignacionId, desde, hoy)).length > 0) return undefined
  const suyas = await justificadas({ asignacionId })
  return suyas.some((a) => a.hasta >= desde)
    ? `Comprobé que los días en que faltó ${nombre} quedaron justificados por su empleador. Cierro el caso.`
    : undefined
}
