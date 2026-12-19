import { z } from 'zod'

export const Estado = z.enum(['apto', 'observado', 'no_apto'])
export type Estado = z.infer<typeof Estado>

export const Cita = z.object({
  clase: z.literal('cita'),
  documentoId: z.string(),
  pagina: z.int(),
  texto: z.string(),
})
export type Cita = z.infer<typeof Cita>

// Una firma o un papel que falta no se puede citar: se deja constancia de qué se buscó y dónde.
export const Ausencia = z.object({
  clase: z.literal('ausencia'),
  documentoId: z.string().nullable(),
  falta: z.string(),
})
export type Ausencia = z.infer<typeof Ausencia>

export const Evidencia = z.discriminatedUnion('clase', [Cita, Ausencia])
export type Evidencia = z.infer<typeof Evidencia>

export const Arreglo = z.object({
  tipo: z.enum(['anexo', 'contrato_corregido', 'carta', 'pedir_documento', 'pedir_firma']),
  resumen: z.string(),
  documentoId: z.string().nullable(),
})
export type Arreglo = z.infer<typeof Arreglo>

const comun = {
  regla: z.string(),
  gravedad: z.enum(['observado', 'no_apto']),
  descripcion: z.string(),
  arreglo: Arreglo.nullable(),
}

// Solo el código puede afirmar que algo falta; lo que observa el modelo siempre lleva cita.
export const Hallazgo = z.discriminatedUnion('origen', [
  z.object({ origen: z.literal('codigo'), ...comun, evidencias: z.array(Evidencia).min(1) }),
  z.object({ origen: z.literal('modelo'), ...comun, evidencias: z.array(Cita).min(1) }),
])
export type Hallazgo = z.infer<typeof Hallazgo>

export const Veredicto = z.object({
  asignacionId: z.string(),
  estado: Estado,
  razon: z.string(),
  hallazgos: z.array(Hallazgo),
})
export type Veredicto = z.infer<typeof Veredicto>
