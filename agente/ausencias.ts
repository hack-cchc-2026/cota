import { ausenciasDe, diasQueVino, justificadas, type Ausencia } from '../lib/ausencias'
import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import {
  avisarAusenciaJustificada,
  avisarQueVino,
  diaDeRegreso,
  enHorario,
  fechaEnChile,
  horaEnChile,
  cubre,
  noVolvio,
  preguntarPorElRegreso,
  recordarFirma,
  recordarRegreso,
  sumarDias,
  tocaRecordarFirma,
  ultimoDiaDeTrabajo,
} from '../lib/reglas'
import type { PlazoVencido } from './avisos'
import { anotar } from './bucle'
import { calendarioOSupuesto, hayAsistencia } from './calendario'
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
      if (avisaRegreso(a) && ultimoDiaDeTrabajo(a, calendario) === hoy) despertar('ausencia_por_terminar')
      // A quien ya no está en la obra no se le espera.
      if (asignaciones.find((x) => x.id === a.asignacionId)?.ingreso !== 'aprobado') continue
      if (cubre(a, hoy)) {
        const marcas = await db.registroDia.count({ where: { asignacionId: a.asignacionId, fecha: comoFecha(hoy), enAsistencia: true } })
        if (marcas > 0) despertar('ausencia_con_marca')
      }
      if (llegoLaAsistencia && diaDeRegreso(a.hasta, calendario) === hoy) {
        const vino = (await diasQueVino(a.asignacionId, hoy, hoy)).length > 0
        const otraAusencia = suyas.some((o) => o.asignacionId === a.asignacionId && o.estado === 'lista' && cubre(o, hoy))
        if (noVolvio(a, { hoy, calendario, llegoLaAsistencia, vino, otraAusencia })) despertar('ausencia_sin_regreso')
      }
    }
  }
  return vencidos
}

// De un solo día no hace falta recordar que vuelve mañana, y una falta ya pasó.
const avisaRegreso = (a: Ausencia) => a.clase !== 'falta' && a.dias > 1

/** Atiende un plazo de una ausencia. Si mientras tanto cambió, no dice nada. */
export async function atenderAusencia(contexto: Contexto, documentoId: string) {
  const { marco } = contexto
  const evento = contexto.evento as PlazoVencido
  const [a] = await ausenciasDe({ id: documentoId, asignacion: { contratoMarcoId: marco.id } })
  if (!a) return
  const calendario = await calendarioOSupuesto(marco.id)
  const regreso = diaDeRegreso(a.hasta, calendario)
  const { trabajadorId } = await db.asignacion.findUniqueOrThrow({ where: { id: a.asignacionId }, select: { trabajadorId: true } })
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
      await aclararCotizado(a)
      await enviar(
        { paraEmpresaId: marco.obra.mandanteId },
        'aviso',
        avisarAusenciaJustificada(a, marco.contratista.razonSocial, regreso && regreso >= evento.fecha ? regreso : null),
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
      if (a.estado !== 'lista' || !regreso) return
      const mensajes = recordarRegreso(a, regreso)
      await enviar(alContratista, 'recordatorio', mensajes.alContratista)
      // A quien está con licencia no se le escribe.
      if (a.clase !== 'licencia') await enviar(alTrabajador, 'recordatorio', mensajes.alTrabajador)
      break
    }
    case 'ausencia_sin_regreso':
      if ((await diasQueVino(a.asignacionId, evento.fecha, evento.fecha)).length > 0) return
      await enviar(alContratista, 'aviso', preguntarPorElRegreso(a))
      break
    case 'ausencia_con_marca':
      await enviar(alContratista, 'aviso', avisarQueVino(a, evento.fecha))
      break
  }
  // La constructora lee la bitácora: aquí no va la clase ni el motivo.
  await anotar(contexto, 'seguir_ausencia', { asignacionId: a.asignacionId }, { plazo: evento.plazo, desde: a.desde, hasta: a.hasta })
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
