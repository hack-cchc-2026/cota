import { z } from 'zod'
import { db } from '../../lib/db'
import { buscarAsignacion, ErrorDeHerramienta } from '../contexto'
import { soloLoNecesario } from '../datos-personales'
import { definir } from './definir'

export const proponerIngreso = definir({
  nombre: 'proponer_ingreso',
  descripcion:
    'Propone dejar entrar a la obra a un trabajador con veredicto apto. Solo crea la propuesta: la aprueba o rechaza una persona.',
  entrada: z.object({ asignacionId: z.string(), fundamento: z.string() }),
  async ejecutar({ asignacionId, fundamento }, contexto) {
    const { veredicto, ingreso } = await buscarAsignacion(contexto, asignacionId)
    if (!contexto.dictaminadas.has(asignacionId) || veredicto !== 'apto') {
      throw new ErrorDeHerramienta('Solo se propone el ingreso de alguien con veredicto apto.')
    }
    soloLoNecesario([fundamento])
    if (ingreso === 'aprobado') return { nota: 'El ingreso ya estaba aprobado.' }

    const pendiente = await db.propuesta.findFirst({
      where: { asignacionId, tipo: 'ingreso', estado: 'pendiente' },
    })
    const propuesta =
      pendiente ??
      (await db.propuesta.create({
        data: {
          tipo: 'ingreso',
          obraId: contexto.marco.obraId,
          contratoMarcoId: contexto.marco.id,
          asignacionId,
          fundamento,
          eventoId: contexto.evento.id,
        },
      }))
    return { propuestaId: propuesta.id, estado: 'pendiente de aprobación' }
  },
})
