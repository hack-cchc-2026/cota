import type Anthropic from '@anthropic-ai/sdk'
import { db } from '../lib/db'
import type { ResultadoDeEvento } from '../lib/tipos'
import type { Prisma } from '../prisma/generated/client'
import { ErrorDeHerramienta, type Contexto } from './contexto'
import type { Herramienta } from './herramientas/definir'
import { clienteDelModelo, conReintento, contar, modeloDelAgente } from './modelo'

// Un evento real usa hasta seis vueltas; cada una vuelve a mandar toda la conversación.
const TOPE_DE_VUELTAS = 12

type Corrida = {
  contexto: Contexto
  herramientas: Herramienta[]
  sistema: string
  pedido: string
  /** Lo que falta para dar el evento por terminado, o null si está completo. */
  loQueFalta: () => string | null
}

export async function correrBucle({
  contexto,
  herramientas,
  sistema,
  pedido,
  loQueFalta,
}: Corrida): Promise<Pick<ResultadoDeEvento, 'estado' | 'vueltas'>> {
  const mensajes: Anthropic.MessageParam[] = [{ role: 'user', content: pedido }]

  for (let vuelta = 1; vuelta <= TOPE_DE_VUELTAS; vuelta++) {
    const respuesta = await conReintento(async () =>
      contar(await clienteDelModelo()
        .messages.stream({
          model: modeloDelAgente(),
          max_tokens: 16000,
          cache_control: { type: 'ephemeral' },
          output_config: { effort: 'medium' },
          system: sistema,
          tools: herramientas.map((h) => h.definicion),
          messages: mensajes,
        })
        .finalMessage()),
    )
    mensajes.push({ role: 'assistant', content: respuesta.content })

    if (respuesta.stop_reason === 'end_turn') {
      const falta = loQueFalta()
      if (!falta) return { estado: 'terminado', vueltas: vuelta }
      mensajes.push({ role: 'user', content: falta })
      continue
    }
    if (respuesta.stop_reason !== 'tool_use') {
      throw new Error(`El modelo se detuvo antes de terminar (${respuesta.stop_reason}).`)
    }

    const pedidas = respuesta.content.filter((b) => b.type === 'tool_use')
    const resultados = await Promise.all(
      pedidas.map((pedida) => usarHerramienta(pedida, herramientas, contexto)),
    )
    mensajes.push({ role: 'user', content: resultados })
  }
  return { estado: 'tope_de_vueltas', vueltas: TOPE_DE_VUELTAS }
}

async function usarHerramienta(
  { id, name, input }: Anthropic.ToolUseBlock,
  herramientas: Herramienta[],
  contexto: Contexto,
): Promise<Anthropic.ToolResultBlockParam> {
  let salida: unknown
  let fallo = false
  try {
    const herramienta = herramientas.find((h) => h.nombre === name)
    if (!herramienta) throw new ErrorDeHerramienta(`No existe la herramienta ${name}.`)
    salida = await herramienta.ejecutar(input, contexto)
  } catch (error) {
    if (!(error instanceof ErrorDeHerramienta)) throw error
    salida = { error: error.message }
    fallo = true
  }
  await anotar(contexto, name, input, salida)
  return { type: 'tool_result', tool_use_id: id, content: JSON.stringify(salida), is_error: fallo }
}

export async function anotar(
  { evento, marco }: Contexto,
  accion: string,
  entrada: unknown,
  salida: unknown,
) {
  const pedida = (entrada as { asignacionId?: unknown } | null)?.asignacionId
  // El id viene del modelo: se anota solo si de verdad es de este contrato marco.
  const asignacion =
    typeof pedida === 'string'
      ? await db.asignacion.findFirst({
          where: { id: pedida, contratoMarcoId: marco.id },
          select: { id: true },
        })
      : null
  await db.bitacora.create({
    data: {
      obraId: marco.obraId,
      actor: 'agente',
      eventoId: evento.id,
      contratoMarcoId: marco.id,
      asignacionId: asignacion?.id,
      accion,
      entrada: entrada as Prisma.InputJsonValue,
      salida: salida as Prisma.InputJsonValue,
    },
  })
}
