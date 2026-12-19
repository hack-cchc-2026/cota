import { z } from 'zod'
import { db } from '../../lib/db'
import { buscarAsignacion, ErrorDeHerramienta, type Contexto } from '../contexto'
import { soloLoNecesario } from '../datos-personales'
import { definir } from './definir'

type Aviso = {
  tipo: 'aviso' | 'recordatorio' | 'escalamiento'
  para: 'contratista' | 'mandante'
  asignacionId: string | null
  asunto: string
  texto: string
}

const MEDIDAS = /multa|retenci|retener/i

/** Lo que el evento no permite decir, o a quién no toca escribirle, lo decide el código. */
function revisarAviso({ para, texto }: Aviso, { evento, porAvisar }: Contexto) {
  if (evento.tipo !== 'plazo_vencido') return
  if (evento.plazo === 'cierre_de_mes' && !porAvisar.has(para)) {
    throw new ErrorDeHerramienta(
      'Al vencer el plazo del mes solo se le escribe a quien pide el evento. No le escribas a nadie más, ni digas en otro mensaje que lo harás.',
    )
  }
  if (evento.plazo === 'contratista_no_responde' && MEDIDAS.test(texto)) {
    throw new ErrorDeHerramienta(
      'El mensaje habla de multas o retenciones. Escríbelo de nuevo sin nombrarlas, ni para decir que no las hay.',
    )
  }
}

async function avisar(pedido: Aviso, contexto: Contexto) {
  const { evento, marco } = contexto
  revisarAviso(pedido, contexto)
  if (pedido.para === 'mandante') {
    soloLoNecesario([pedido.asunto, pedido.texto], { hayDeuda: contexto.retencion !== null })
  }
  // A veces el modelo deja el trabajador vacío en vez de null.
  const { para, ...aviso } = { ...pedido, asignacionId: pedido.asignacionId || null }
  // Los montos del riesgo los agrega el código: el modelo no los calcula ni los reescribe.
  if (para === 'mandante' && !aviso.asignacionId && contexto.riesgo) aviso.texto = `${aviso.texto.trim()}\n\n${contexto.riesgo}`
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
