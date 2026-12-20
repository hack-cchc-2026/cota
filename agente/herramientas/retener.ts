import { z } from 'zod'
import { db } from '../../lib/db'
import { citar, respaldosPara } from '../../lib/reglas'
import { ErrorDeHerramienta } from '../contexto'
import { soloLoNecesario } from '../datos-personales'
import { explicarCalculo } from '../mes'
import { respaldosLegales } from '../respaldos'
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
    soloLoNecesario([fundamento], { hayDeuda: true })
    // El respaldo lo agrega el código: el modelo no cita leyes por su cuenta.
    const citas = respaldosPara(respaldosLegales(), 'mandante', ['retencion']).map((r) => `Respaldo: ${citar(r)}`)
    const datos = {
      monto: retencion.monto,
      fundamento: [fundamento.trim(), ...citas, `Cálculo:\n${explicarCalculo(retencion)}`].join('\n\n'),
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
