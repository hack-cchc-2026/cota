import { z } from 'zod'
import { db } from '../lib/db'
import { CambioDeDia, contratoVigente, leerHorario, reunirMarco, seTrabaja, type Calendario } from '../lib/reglas'
import { FichaTrabajador } from '../lib/tipos'
import { marcoLeido } from './lecturas'

// Qué días abre la obra para cada contrato marco, y qué llegó de cada día. Lo consultan todas las
// reglas que despierta el reloj.

// Si el contrato no dice su horario, o no se entiende, se supone la semana corriente, igual que en
// las pantallas: es peor que el reloj se quede callado.
const SUPUESTO = leerHorario('lunes a viernes de 8:00 a 18:00 horas')

const comoFecha = (fecha: string) => new Date(`${fecha}T00:00:00Z`)
const Anotado = z.object({ dias: z.array(CambioDeDia) })

/**
 * Los días que cambian por acuerdos que el contratista ya confirmó, del más antiguo al más nuevo.
 * Un acuerdo sin confirmar todavía no cambia nada.
 */
export async function cambiosAcordados(contratoMarcoId: string): Promise<CambioDeDia[]> {
  const casos = await db.caso.findMany({
    where: { contratoMarcoId, tipo: 'acuerdo', estado: 'cerrado', cierre: { startsWith: 'Aprobado' } },
    orderBy: { abiertoEn: 'asc' },
    select: { clave: true },
  })
  if (casos.length === 0) return []
  // Los días, tal como se entendieron, quedaron anotados al registrar el acuerdo.
  const eventos = casos.map((c) => c.clave.replace(/^acuerdo:/, ''))
  const anotaciones = await db.bitacora.findMany({
    where: { accion: 'responder_mensaje', eventoId: { in: eventos } },
    select: { eventoId: true, entrada: true },
  })
  return eventos.flatMap((id) => {
    const anotado = anotaciones.find((a) => a.eventoId === id)
    return Anotado.safeParse(anotado?.entrada).data?.dias ?? []
  })
}

/** El calendario de un contrato marco, o null si todavía no se ha leído el contrato. */
export async function calendarioDe(contratoMarcoId: string): Promise<Calendario | null> {
  const reglas = reunirMarco(await marcoLeido(contratoMarcoId))
  if (!reglas) return null
  const valor = (campo: string) => reglas.ficha.datos.find((d) => d.campo === campo)
  const horario = leerHorario(valor('horario_obra')?.texto ?? '')
  return {
    horario: horario.dias.size > 0 ? horario : SUPUESTO,
    desde: valor('fecha_inicio')?.valor,
    hasta: valor('fecha_termino')?.valor,
    cambios: await cambiosAcordados(contratoMarcoId),
  }
}

/** El calendario, o la semana corriente si todavía no se ha leído el contrato. */
export const calendarioOSupuesto = async (contratoMarcoId: string): Promise<Calendario> =>
  (await calendarioDe(contratoMarcoId)) ?? { horario: SUPUESTO }

/** Cuándo termina el contrato de trabajo de una persona, con sus anexos. null si no tiene fecha o no se ha leído. */
export async function terminoDelContrato(asignacionId: string): Promise<string | null> {
  const documentos = await db.documento.findMany({
    where: { asignacionId, origen: 'subido', leidoEn: { not: null } },
    orderBy: { creadoEn: 'desc' },
    select: { id: true, lectura: true },
  })
  const { dato } = contratoVigente(
    documentos.flatMap(({ id, lectura }) => {
      const ficha = FichaTrabajador.safeParse(lectura).data
      return ficha ? [{ documentoId: id, ficha }] : []
    }),
  )
  return dato('fecha_termino')?.valor ?? null
}

export const obrasConGente = (obraId?: string) =>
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

export async function marcosQueTrabajan<M extends { id: string }>(marcos: M[], hoy: string): Promise<M[]> {
  const conTrabajo: M[] = []
  for (const marco of marcos) {
    const calendario = await calendarioDe(marco.id)
    if (calendario && seTrabaja(hoy, calendario)) conTrabajo.push(marco)
  }
  return conTrabajo
}

/** Si ya llegó la hoja del día, aunque todavía esté en la cola. */
export async function hayAsistencia(obraId: string, hoy: string): Promise<boolean> {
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

export const hayFicha = async (contratoMarcoId: string, hoy: string) =>
  (await db.fichaDiaria.count({
    where: { contratoMarcoId, fecha: comoFecha(hoy), cerradaEn: { not: null } },
  })) > 0
