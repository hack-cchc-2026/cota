import { z } from 'zod'

export const Parte = z.discriminatedUnion('rol', [
  z.object({ rol: z.literal('mandante'), empresaId: z.string() }),
  z.object({ rol: z.literal('contratista'), empresaId: z.string() }),
])
export type Parte = z.infer<typeof Parte>

const comun = {
  id: z.string(),
  obraId: z.string(),
  porCuentaDe: Parte,
  creadoEn: z.iso.datetime({ offset: true }),
}

const fecha = z.iso.date()

export const Evento = z.discriminatedUnion('tipo', [
  z.object({
    ...comun,
    tipo: z.literal('contrato_marco_recibido'),
    contratoMarcoId: z.string(),
    documentoId: z.string(),
  }),
  z.object({
    ...comun,
    tipo: z.literal('documentos_recibidos'),
    contratoMarcoId: z.string(),
    documentos: z
      .array(z.object({ documentoId: z.string(), asignacionId: z.string() }))
      .min(1),
  }),
  z.object({
    ...comun,
    tipo: z.literal('ficha_diaria_recibida'),
    contratoMarcoId: z.string(),
    fichaDiariaId: z.string(),
    fecha,
  }),
  z.object({
    ...comun,
    tipo: z.literal('asistencia_recibida'),
    documentoId: z.string(),
    fecha,
  }),
  z.object({
    ...comun,
    tipo: z.literal('cierre_de_mes_recibido'),
    contratoMarcoId: z.string(),
    /** El mes que se cierra, como AAAA-MM. */
    periodo: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    /** El F30-1 y las planillas que se subieron. */
    documentos: z.array(z.string()).min(1),
  }),
  z.object({
    ...comun,
    tipo: z.literal('plazo_vencido'),
    plazo: z.enum([
      'sin_asistencia',
      'sin_ficha',
      'papel_por_vencer',
      'ausencia_dos_dias',
      'contratista_no_responde',
      'cierre_de_mes',
    ]),
    contratoMarcoId: z.string().nullable(),
    asignacionId: z.string().nullable(),
    fecha,
    /** Con `sin_asistencia` y `sin_ficha`: a las 9:00 se recuerda y a las 10:00 se escala. */
    paso: z.enum(['recordar', 'escalar']).optional(),
    /** Con `contratista_no_responde`: en qué evento se le pidió y qué toca hacer ahora. */
    pedido: z
      .object({ eventoId: z.string(), paso: z.enum(['recordar', 'escalar']) })
      .optional(),
  }),
])
export type Evento = z.infer<typeof Evento>

export type ResultadoDeEvento = {
  eventoId: string
  estado: 'terminado' | 'tope_de_vueltas' | 'fallido'
  vueltas: number
  error: string | null
}

/** La única función del agente que llama el proceso de fondo. */
export type ProcesarEvento = (evento: Evento) => Promise<ResultadoDeEvento>
