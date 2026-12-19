import { z } from 'zod'
import { ErrorDeHerramienta } from '../contexto'
import { guardarHallazgos } from '../dia'
import { definir } from './definir'

export const registrarCruce = definir({
  nombre: 'registrar_cruce',
  descripcion:
    'Guarda tu juicio sobre los pendientes del cruce del día. Los hallazgos del código ya están guardados: no los repitas. La evidencia la agrega el código.',
  entrada: z.object({
    juicios: z.array(
      z.object({
        registroDiaId: z.string(),
        conclusion: z.enum(['cumple', 'observado']),
        descripcion: z.string(),
      }),
    ),
  }),
  async ejecutar({ juicios }, contexto) {
    const nuevos = juicios.map(({ registroDiaId, conclusion, descripcion }) => {
      const pendiente = contexto.pendientesDelDia.get(registroDiaId)
      if (!pendiente) throw new ErrorDeHerramienta(`No hay un pendiente para ${registroDiaId}.`)
      const { regla, evidencias } = pendiente
      return { registroDiaId, conclusion, descripcion, regla, evidencias }
    })
    await guardarHallazgos(
      contexto,
      nuevos.flatMap(({ conclusion, ...juicio }) =>
        conclusion === 'cumple'
          ? []
          : [{ origen: 'modelo' as const, gravedad: conclusion, arreglo: null, ...juicio }],
      ),
    )
    for (const { registroDiaId, conclusion } of nuevos) {
      contexto.pendientesDelDia.delete(registroDiaId)
      if (conclusion !== 'cumple') contexto.porAvisar.add('contratista')
    }
    return { guardados: nuevos.length }
  },
})
