import { z } from 'zod'

// Las fuentes del análisis de retención: ley, reglamento, dictámenes y sentencias. La copia guardada
// está en contenido/legal/fuentes-de-retencion.json y se leyó completa antes de escribirla. Los
// conectores solo la comparan con lo de hoy: ninguno cambia el resultado del análisis.

/** Las condiciones que se revisan antes de retener. La regla está en lib/reglas/analisis-de-retencion.ts. */
export const CRITERIOS = ['acreditacion', 'plazo', 'monto', 'concepto', 'obra', 'saldo', 'destino'] as const
export type ClaveDeCriterio = (typeof CRITERIOS)[number]

/** Las partes del monto que se arriesga que salen de una norma. La cuenta está en lib/reglas/no-retener.ts. */
export const PARTES_DEL_CALCULO = ['deuda', 'reajustes', 'aviso', 'anos', 'recargo', 'costas', 'sueldos_corren'] as const
export type ClaveDeParte = (typeof PARTES_DEL_CALCULO)[number]

const Leido = z.enum(['texto_vigente', 'fallo_completo', 'resumen_oficial', 'prensa'])

const enlaceSeguro = z.url({ protocol: /^https$/ })

export const Fuente = z.object({
  clave: z.string(),
  clase: z.enum(['ley', 'reglamento', 'dictamen', 'sentencia']),
  nombre: z.string(),
  /** Fecha del fallo o del dictamen. null en las normas: rige el texto vigente. */
  fecha: z.iso.date().nullable(),
  /** Las palabras exactas de la fuente. null si solo se leyó un resumen: entonces no se cita. */
  cita: z.string().nullable(),
  /** Qué significa, en simple. */
  dice: z.string(),
  /** Cómo se leyó: se le dice a quien mira, porque no todas pesan igual. */
  leido: Leido,
  revisadaEl: z.iso.date(),
  enlace: enlaceSeguro,
  criterios: z.array(z.enum(CRITERIOS)),
  /** Qué parte del monto sale de esta norma: si cambia, se avisa al lado de la cifra. */
  calculo: z.array(z.enum(PARTES_DEL_CALCULO)),
  /** Con qué se vuelve a pedir en LeyChile. Solo las normas. */
  leychile: z.object({ idNorma: z.number().int(), articulo: z.string() }).nullable(),
  /** Solo lo cambia el abogado. */
  confirmada: z.boolean(),
})
export type Fuente = z.infer<typeof Fuente>

/** Por qué el tribunal condenó en costas, o por qué no. */
export const MOTIVOS_DE_COSTAS = ['perdio_todo', 'gano_en_parte', 'sin_motivo_plausible', 'con_motivo_plausible'] as const
export type MotivoDeCostas = (typeof MOTIVOS_DE_COSTAS)[number]

/** Un juicio parecido al caso que se mira, y qué pasó con las costas. Sin nombres de las partes. */
export const CasoParecido = z.object({
  rol: z.string().min(1).max(40),
  tribunal: z.string().min(1).max(120),
  fecha: z.iso.date().nullable(),
  que: z.string().max(600),
  costas: z.enum(['hubo_condena', 'sin_condena', 'no_se_lee']),
  motivos: z.array(z.enum(MOTIVOS_DE_COSTAS)),
  /** Las palabras del tribunal sobre las costas. null si no se pueden mostrar sin nombrar a alguien. */
  criterio: z.string().max(600).nullable(),
  enlace: enlaceSeguro,
})
export type CasoParecido = z.infer<typeof CasoParecido>

/** Lo único que sale de la plataforma para buscar: de qué tipo es el caso. Ni nombres, ni RUT, ni montos. */
export const CasoConcreto = z.object({
  cotizaciones: z.boolean(),
  sueldos: z.boolean(),
  /** El contratista no entregó el certificado, o no sirve. */
  sinCertificado: z.boolean(),
})
export type CasoConcreto = z.infer<typeof CasoConcreto>

const CasoGuardado = CasoParecido.extend({ temas: z.array(z.enum(['cotizaciones', 'sueldos'])).min(1), leido: Leido })
export type CasoGuardado = z.infer<typeof CasoGuardado>

export const Fuentes = z.object({
  fuentes: z.array(Fuente),
  /** Lo que se le pregunta al buscador de sentencias, y a qué criterio le toca lo que encuentre. */
  consultas: z.array(z.object({ criterio: z.enum(CRITERIOS), texto: z.string() })),
  /** Juicios parecidos ya leídos. Se ven siempre, con o sin la API. */
  casos: z.array(CasoGuardado),
})
export type Fuentes = z.infer<typeof Fuentes>

/** Lo que devuelve el buscador de sentencias. Sin nombres de las partes: el análisis no los necesita. */
export const SentenciaEncontrada = z.object({
  rol: z.string().min(1).max(40),
  tribunal: z.string().min(1).max(120),
  fecha: z.iso.date(),
  resumen: z.string().max(600),
  enlace: enlaceSeguro,
})
export type SentenciaEncontrada = z.infer<typeof SentenciaEncontrada>

export type ConectorDeLeyes = {
  /** El texto vigente hoy de un artículo, completo. Si falla, lanza un error. */
  leer(articulo: { idNorma: number; articulo: string }): Promise<string>
}
export type ConectorDeSentencias = {
  /** Las sentencias dictadas después de `desde` (AAAA-MM-DD), de la más nueva a la más antigua. */
  buscar(consulta: { texto: string; desde: string; limite: number }): Promise<SentenciaEncontrada[]>
  /** Los juicios laborales más recientes parecidos al caso que se está mirando, con su criterio sobre las costas. */
  parecidos(caso: CasoConcreto, limite: number): Promise<CasoParecido[]>
}
export type Conectores = { leyes: ConectorDeLeyes | null; sentencias: ConectorDeSentencias | null }

/** Cómo salió la revisión de hoy. `sin_conectar`: se usa la copia guardada y se dice su fecha. */
export type EstadoDeRevision = 'sin_conectar' | 'al_dia' | 'sin_respuesta'
export type FuenteRevisada = Fuente & { revision: 'guardada' | 'al_dia' | 'cambio' }
export type SentenciaNueva = SentenciaEncontrada & { criterio: ClaveDeCriterio }
export type RevisionDeFuentes = {
  fuentes: FuenteRevisada[]
  nuevas: SentenciaNueva[]
  leyes: EstadoDeRevision
  sentencias: EstadoDeRevision
}
