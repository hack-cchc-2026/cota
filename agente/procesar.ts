import { db } from '../lib/db'
import { fechaEnChile } from '../lib/reglas'
import { Evento, type ProcesarEvento, type ResultadoDeEvento } from '../lib/tipos'
import type { Evento as FilaDeEvento } from '../prisma/generated/client'
import { anotar, correrBucle } from './bucle'
import { abrirContexto } from './contexto'
import { HERRAMIENTAS } from './herramientas'
import { reglasDelMarco } from './lecturas'
import { sistema } from './sistema'

type EventoDe<T extends Evento['tipo']> = Extract<Evento, { tipo: T }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export const procesarEvento: ProcesarEvento = async (evento) => {
  try {
    return { eventoId: evento.id, ...(await atender(evento)), error: null }
  } catch (error) {
    console.error(`Falló el evento ${evento.id}:`, error)
    const mensaje = error instanceof Error ? error.message : String(error)
    return { eventoId: evento.id, estado: 'fallido', vueltas: 0, error: mensaje }
  }
}

/** Arma el evento a partir de su fila en la cola. */
export function eventoDesdeFila(fila: FilaDeEvento): Evento {
  return Evento.parse({
    ...(fila.datos as object),
    id: fila.id,
    tipo: fila.tipo,
    obraId: fila.obraId,
    porCuentaDe: { rol: fila.porCuentaDeRol, empresaId: fila.porCuentaDeEmpresaId },
    creadoEn: fila.creadoEn.toISOString(),
  })
}

async function atender(evento: Evento): Promise<Salida> {
  switch (evento.tipo) {
    case 'contrato_marco_recibido':
      return leerMarco(evento)
    case 'documentos_recibidos':
      return revisarDocumentos(evento)
    default:
      throw new Error(`El agente todavía no atiende eventos de tipo ${evento.tipo}.`)
  }
}

// Extraer las reglas no necesita decisiones: basta el lector, sin pasar por el bucle.
async function leerMarco(evento: EventoDe<'contrato_marco_recibido'>): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const { documentoId, ficha } = await reglasDelMarco(contexto, evento.documentoId)
  await anotar(contexto, 'leer_contrato_marco', { documentoId }, ficha)
  return { estado: 'terminado', vueltas: 0 }
}

async function revisarDocumentos(evento: EventoDe<'documentos_recibidos'>): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const ids = [...new Set(evento.documentos.map((d) => d.asignacionId))]
  const asignaciones = await db.asignacion.findMany({
    where: { id: { in: ids }, contratoMarcoId: contexto.marco.id },
    include: { trabajador: true },
  })
  if (asignaciones.length !== ids.length) {
    throw new Error('El evento trae trabajadores que no son de este contrato marco.')
  }

  const pedido = JSON.stringify({
    evento: 'Llegaron documentos de trabajadores',
    hoy: fechaEnChile(),
    obra: contexto.marco.obra.nombre,
    contratista: contexto.marco.contratista.razonSocial,
    trabajadores: asignaciones.map(({ id, trabajador }) => ({
      asignacionId: id,
      nombre: `${trabajador.nombres} ${trabajador.apellidos}`,
      documentosNuevos: evento.documentos
        .filter((d) => d.asignacionId === id)
        .map((d) => d.documentoId),
    })),
  })

  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS,
    sistema: sistema(),
    pedido,
    loQueFalta: () => {
      const faltan = ids.filter((id) => !contexto.dictaminadas.has(id))
      return faltan.length > 0 ? `Falta registrar el veredicto de: ${faltan.join(', ')}.` : null
    },
  })
}
