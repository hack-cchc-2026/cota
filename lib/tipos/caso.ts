import { z } from 'zod'
import { Evidencia } from './veredicto'

// Un caso es algo de lo que el agente se hace cargo hasta que se cierra: no un aviso suelto. Lo
// detecta el código; el agente lo explica, deja la solución hecha, pide aprobación y le da
// seguimiento hasta que alguien lo resuelve.

export const TipoCaso = z.enum([
  /** El contrato de un trabajador vence y la faena sigue: hay que prorrogarlo. */
  'contrato_por_vencer',
  /** El contrato de un trabajador vence junto con la faena: hay que avisar el término. */
  'termino_de_contrato',
  /** Un papel del legajo con vigencia (examen de altura, permiso de trabajo) está por vencer. */
  'papel_por_vencer',
  /** Un trabajador habilitado lleva días seguidos sin marcar asistencia. */
  'ausencias_repetidas',
  /** Algo que se le pidió al contratista sigue sin respuesta. */
  'sin_respuesta',
  /** El contratista pidió desvincular a un trabajador: revisión antes de firmar nada. */
  'desvinculacion',
  /** A una persona de una meta del contratista le falta algo para entrar en la fecha. */
  'meta_pendiente',
  /** Una meta ya no se cumple completa: el agente propone una alternativa. */
  'meta_en_riesgo',
  /** La constructora acordó algo con un contratista (un día libre que se recupera): queda registrado. */
  'acuerdo',
  /** Alguien llegó a la portería y no pudo entrar. Se cierra cuando entra. */
  'ingreso_impedido',
  /**
   * Alguien trabajó en la obra sin estar habilitado: el agente propone suspender su ingreso hasta
   * que se regularice. Se cierra cuando se levanta la suspensión.
   */
  'suspension_de_ingreso',
])
export type TipoCaso = z.infer<typeof TipoCaso>

export const EstadoCaso = z.enum([
  'abierto',
  /** Hay una propuesta del agente esperando que una persona la decida. */
  'esperando_aprobacion',
  /** Se le pidió algo a una parte y el agente espera su respuesta. */
  'esperando_respuesta',
  /** Pasó el segundo plazo y el agente se lo pasó al administrador de obra. */
  'escalado',
  'cerrado',
])
export type EstadoCaso = z.infer<typeof EstadoCaso>

/** Lo que el agente propone hacer. Nunca se ejecuta solo: una persona lo aprueba o lo rechaza. */
export const AccionPropuesta = z.enum([
  /** Enviar a firma el documento ya redactado (anexo de prórroga, carta de aviso de término). */
  'enviar_a_firma',
  /** Pedirle a una parte un papel o un dato. */
  'pedir_documento',
  /** Esperar a que se resuelva algo antes de seguir (por ejemplo, ponerse al día en cotizaciones). */
  'resolver_antes',
  /** No hacer nada todavía: el agente explica por qué. */
  'no_hacer_nada',
  /** Que el contratista confirme un acuerdo con la constructora. Al confirmarlo queda registrado. */
  'confirmar_acuerdo',
  /**
   * Aceptar lo que propuso la otra parte al rechazar la propuesta anterior. Si trae documento, es
   * la versión nueva ya redactada; al aceptarla vuelve a quien firma.
   */
  'aceptar_contrapropuesta',
  /** Que la portería no deje entrar a un trabajador hasta que se regularice. Lo decide la constructora. */
  'suspender_ingreso',
  /** Levantar una suspensión del ingreso: el agente comprobó que se regularizó. */
  'levantar_suspension',
])
export type AccionPropuesta = z.infer<typeof AccionPropuesta>

export const PropuestaDelCaso = z.object({
  accion: AccionPropuesta,
  /** Qué propone, en una frase, para el administrativo de obra. */
  resumen: z.string(),
  /** Quién la aprueba. */
  decide: z.enum(['mandante', 'contratista']),
  /** El borrador listo para firmar, si la propuesta lo lleva. */
  documentoId: z.string().nullable(),
})
export type PropuestaDelCaso = z.infer<typeof PropuestaDelCaso>

export const SiNadieResponde = z.object({
  /** AAAA-MM-DD: el día en que, sin respuesta, el agente da el paso siguiente. */
  fechaLimite: z.iso.date(),
  /** Qué pasa ese día, sin hablarle a nadie, porque lo leen las dos partes: «Recordatorio a Pinturas Soto». */
  siguientePaso: z.string(),
})
export type SiNadieResponde = z.infer<typeof SiNadieResponde>

/** El mismo caso contado a cada rol. El trabajador solo lo ve si el caso es suyo. */
export const TextosDelCaso = z.object({
  administrativo: z.string(),
  contratista: z.string(),
  /** Cercano y sin jerga: «Tu contrato termina el 24. Ya pedí que te lo renueven». */
  trabajador: z.string().nullable(),
})
export type TextosDelCaso = z.infer<typeof TextosDelCaso>

/** Un paso del seguimiento, en primera persona y con fecha: «Le pedí el anexo a Pinturas Soto». */
export const PasoDelCaso = z.object({
  en: z.iso.datetime({ offset: true }),
  texto: z.string(),
})
export type PasoDelCaso = z.infer<typeof PasoDelCaso>

/** Un criterio de la obra que cambió lo que el agente habría hecho, para decirlo en el caso. */
export const CriterioAplicado = z.object({
  correccionId: z.string(),
  /** «Esto antes lo habría observado; lo dejo pasar por el criterio del 19 de diciembre». */
  texto: z.string(),
})
export type CriterioAplicado = z.infer<typeof CriterioAplicado>

export const Caso = z.object({
  /** Lo identifica: el mismo problema no abre dos casos. Ej. `contrato_por_vencer:<asignacionId>:2026-12-24`. */
  clave: z.string(),
  tipo: TipoCaso,
  estado: EstadoCaso,
  obraId: z.string(),
  contratoMarcoId: z.string().nullable(),
  asignacionId: z.string().nullable(),
  /** Una línea para la lista: «El contrato de Rosa Muñoz vence el 24». */
  titulo: z.string(),
  quePasa: z.string(),
  consecuencia: z.string(),
  propuesta: PropuestaDelCaso.nullable(),
  siNadieResponde: SiNadieResponde.nullable(),
  textos: TextosDelCaso,
  evidencias: z.array(Evidencia),
  criterioAplicado: CriterioAplicado.nullable(),
  /** Lo que ya hizo el agente, del más antiguo al más nuevo. */
  pasos: z.array(PasoDelCaso),
})
export type Caso = z.infer<typeof Caso>

/** El parte de la mañana: un plan corto para el administrador, no una lista de alertas. */
export const ParteDeLaManana = z.object({
  fecha: z.iso.date(),
  /** «Hoy hay 3 cosas: dos ya las dejé listas, una necesita tu aprobación». */
  resumen: z.string(),
  /** Claves de los casos que el agente dejó resueltos o en marcha sin necesitar a nadie. */
  resueltos: z.array(z.string()),
  /** Claves de los casos que esperan la aprobación de una persona. */
  porAprobar: z.array(z.string()),
  /** Claves de los casos que siguen esperando a otra parte. */
  enEspera: z.array(z.string()),
})
export type ParteDeLaManana = z.infer<typeof ParteDeLaManana>
