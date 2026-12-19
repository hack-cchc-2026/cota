import { z } from 'zod'
import { db } from '../../lib/db'
import { ErrorDeHerramienta } from '../contexto'
import { explicarCalculo } from '../mes'
import { definir } from './definir'

export const proponerRetencion = definir({
  nombre: 'proponer_retencion',
  descripcion:
    'Propone retener del estado de pago mientras no se regularice el cierre de mes. Solo crea la propuesta: la decide el administrador de obra. El monto y su cálculo los pone el código; tú escribes el fundamento.',
  entrada: z.object({ fundamento: z.string() }),
  async ejecutar({ fundamento }, contexto) {
    const { retencion, evento, marco } = contexto
    if (!retencion) {
      throw new ErrorDeHerramienta('No corresponde proponer una retención en este evento.')
    }
    const datos = {
      monto: retencion.monto,
      fundamento: `${fundamento.trim()}\n\nCálculo:\n${explicarCalculo(retencion)}`,
    }
    const propuesta = retencion.propuestaId
      ? await db.propuesta.update({ where: { id: retencion.propuestaId }, data: datos })
      : await db.propuesta.create({
          data: {
            ...datos,
            tipo: 'retencion',
            obraId: marco.obraId,
            contratoMarcoId: marco.id,
            eventoId: evento.id,
          },
        })
    retencion.propuestaId = propuesta.id
    contexto.retencionPropuesta = true
    return { propuestaId: propuesta.id, monto: propuesta.monto, estado: 'pendiente de decisión' }
  },
})
