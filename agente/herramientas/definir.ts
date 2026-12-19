import type Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import { ErrorDeHerramienta, type Contexto } from '../contexto'

export type Herramienta = {
  nombre: string
  definicion: Anthropic.Tool
  ejecutar: (entrada: unknown, contexto: Contexto) => Promise<unknown>
}

export function definir<E extends z.ZodObject>(herramienta: {
  nombre: string
  descripcion: string
  entrada: E
  ejecutar: (entrada: z.infer<E>, contexto: Contexto) => Promise<unknown>
}): Herramienta {
  const { nombre, descripcion, entrada, ejecutar } = herramienta
  const { $schema: _, ...esquema } = z.toJSONSchema(entrada, {
    // La API rechaza mínimos y máximos en un esquema estricto, y z.int() los agrega.
    override: ({ jsonSchema }) => {
      delete jsonSchema.minimum
      delete jsonSchema.maximum
    },
  })
  return {
    nombre,
    definicion: {
      name: nombre,
      description: descripcion,
      strict: true,
      input_schema: esquema as Anthropic.Tool.InputSchema,
    },
    async ejecutar(recibida, contexto) {
      const revisada = entrada.safeParse(recibida)
      if (!revisada.success) throw new ErrorDeHerramienta(z.prettifyError(revisada.error))
      return ejecutar(revisada.data, contexto)
    },
  }
}
