import { z } from 'zod'
import { db } from '../../lib/db'
import { buscarAsignacion, type Contexto } from '../contexto'
import { definir } from './definir'

type Aviso = {
  tipo: 'aviso' | 'recordatorio' | 'escalamiento'
  para: 'contratista' | 'mandante'
  asignacionId: string | null
  asunto: string
  texto: string
}

async function avisar({ para, ...aviso }: Aviso, contexto: Contexto) {
  const { evento, marco } = contexto
  if (aviso.asignacionId) await buscarAsignacion(contexto, aviso.asignacionId)
  // Un aviso por destinatario y trabajador en cada evento, aunque el evento se reintente.
  const clave = [evento.id, marco.id, aviso.tipo, para, aviso.asignacionId ?? 'general'].join(':')
  const { id } = await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      ...aviso,
      clave,
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      eventoId: evento.id,
      paraEmpresaId: para === 'contratista' ? marco.contratistaId : marco.obra.mandanteId,
    },
  })
  contexto.avisados.add(para)
  return { avisoId: id }
}

const contenido = {
  asignacionId: z
    .string()
    .nullable()
    .describe('El trabajador del que se trata, o null si es sobre varios o no está registrado'),
  asunto: z.string(),
  texto: z.string(),
}

export const enviarAviso = definir({
  nombre: 'enviar_aviso',
  descripcion:
    'Envía un aviso al contratista o a la constructora, para pedir correcciones o informar. Solo sale un aviso general por destinatario: si hay varios trabajadores con problemas, júntalos en uno.',
  entrada: z.object({ para: z.enum(['contratista', 'mandante']), ...contenido }),
  ejecutar: (entrada, contexto) => avisar({ ...entrada, tipo: 'aviso' }, contexto),
})

export const recordar = definir({
  nombre: 'recordar',
  descripcion:
    'Le recuerda al contratista, en un solo mensaje, lo que ya se le pidió y sigue pendiente.',
  entrada: z.object({ asunto: z.string(), texto: z.string() }),
  ejecutar: (entrada, contexto) =>
    avisar(
      { ...entrada, asignacionId: null, tipo: 'recordatorio', para: 'contratista' },
      contexto,
    ),
})

export const escalar = definir({
  nombre: 'escalar',
  descripcion:
    'Le pide al administrador de obra que intervenga, cuando el contratista no lo puede resolver con una corrección o el caso no admite espera.',
  entrada: z.object(contenido),
  ejecutar: (entrada, contexto) =>
    avisar({ ...entrada, tipo: 'escalamiento', para: 'mandante' }, contexto),
})
