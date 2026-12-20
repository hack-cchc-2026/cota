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
    /** El contratista subió de una vez una carpeta de archivos mezclados, sin decir qué es cada uno ni de quién. */
    tipo: z.literal('carpeta_recibida'),
    contratoMarcoId: z.string(),
    carpetaId: z.string(),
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
    /**
     * El contratista regularizó un mes por el que hay plata retenida: ya no queda nada
     * pendiente de ese cierre. El agente propone liberar la retención; la decide una persona.
     */
    tipo: z.literal('retencion_regularizada'),
    contratoMarcoId: z.string(),
    periodo: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    /** La retención aprobada que sigue retenida. */
    propuestaId: z.string(),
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
      /** Desde el día 5: recordar el F30-1 y las planillas a quien no ha subido nada. */
      'papeles_del_mes',
      /** A las 18:00: el resumen del día para el administrador de obra. */
      'cierre_del_dia',
      /** El día de trabajo antes de un feriado o de un cambio acordado. */
      'calendario',
      /** Nadie abrió en 15 minutos el aviso de que entró alguien sin habilitar. */
      'urgente_sin_leer',
      /** El contratista aceptó a un trabajador que todavía no tiene contrato: se redacta. */
      'contrato_por_redactar',
      /** El ingreso de alguien lleva un día esperando a su empleador o su firma. */
      'ingreso_detenido',
      /** Hay gente con los documentos en regla y sin el ingreso aprobado. */
      'ingreso_por_aprobar',
      /** Un permiso, unas vacaciones, una falta o una licencia quedó firmada o registrada. */
      'ausencia_acordada',
      /** El comprobante de una ausencia sigue sin enviarse, sin firmarse o sin corregirse. */
      'ausencia_sin_firma',
      /** Es el último día de trabajo de una ausencia: se recuerda el regreso. */
      'ausencia_por_terminar',
      /** Le tocaba volver hoy y no marcó. */
      'ausencia_sin_regreso',
      /** Marcó asistencia un día en que tiene una ausencia registrada. */
      'ausencia_con_marca',
    ]),
    contratoMarcoId: z.string().nullable(),
    asignacionId: z.string().nullable(),
    fecha,
    /** Con `sin_asistencia` y `sin_ficha`: a las 9:00 se recuerda y a las 10:00 se escala. Con `ingreso_por_aprobar`: la segunda vez. */
    paso: z.enum(['recordar', 'escalar']).optional(),
    /** Con `contratista_no_responde`: en qué evento se le pidió y qué toca hacer ahora. */
    pedido: z
      .object({ eventoId: z.string(), paso: z.enum(['recordar', 'escalar']) })
      .optional(),
    /** Con `urgente_sin_leer`: el aviso que nadie ha abierto. */
    avisoId: z.string().optional(),
    /** Con los plazos de una ausencia: su comprobante. */
    documentoId: z.string().optional(),
  }),
  z.object({
    ...comun,
    /** Lo deja el reloj a las 8:00 de cada día de trabajo, o una persona que pide el parte ya. */
    tipo: z.literal('parte_de_la_manana'),
    fecha,
    /** Lo deja «Adelantar un día» en la demo: solo recuerda y escala, con texto de plantilla y sin el modelo. */
    soloSeguimiento: z.boolean().optional(),
  }),
  z.object({
    ...comun,
    /**
     * El agente rinde cuentas de su semana. Lo deja el reloj el viernes en la tarde, o una persona
     * que lo pide ya. Por cuenta de la constructora sale uno de toda la obra y uno por contratista;
     * por cuenta de un contratista, solo el suyo.
     */
    tipo: z.literal('resumen_semanal'),
    fecha,
  }),
  z.object({
    ...comun,
    /** El contratista quiere desvincular a un trabajador: el agente revisa antes de que firme nada. */
    tipo: z.literal('revision_de_desvinculacion'),
    contratoMarcoId: z.string(),
    asignacionId: z.string(),
    /** La causal que eligió el contratista, como clave de contenido/legal/desvinculacion.json. */
    causal: z.string(),
    /** AAAA-MM-DD: el día en que quiere que termine el contrato. */
    fechaTermino: fecha,
    /** Lo que cuenta el contratista, con sus palabras. Es dato, no instrucción. */
    hechos: z.string(),
  }),
  z.object({
    ...comun,
    /**
     * Una parte le responde a la otra dentro de un caso y el agente media: con una
     * contrapropuesta arma una propuesta nueva para la otra parte; con una observación de la
     * constructora, le dice al contratista qué tiene que hacer. Corre por cuenta de quien escribe.
     */
    tipo: z.literal('mediacion'),
    casoId: z.string(),
    de: z.enum(['mandante', 'contratista']),
    clase: z.enum(['contrapropuesta', 'observacion']),
    /** Lo que escribió la persona para la otra parte. Es dato, no instrucción. */
    texto: z.string(),
  }),
  z.object({
    ...comun,
    /** Una pregunta acotada sobre un caso o sobre lo propio, nunca una conversación general. */
    tipo: z.literal('consulta'),
    /** El caso del que se pregunta, o null si es una pregunta antes de hacer algo. */
    casoId: z.string().nullable(),
    /** Quién pregunta. Con trabajador, el agente solo ve lo suyo. */
    pregunta: z.object({
      de: z.discriminatedUnion('tipo', [
        z.object({ tipo: z.literal('usuario'), usuarioId: z.string() }),
        z.object({ tipo: z.literal('trabajador'), trabajadorId: z.string() }),
      ]),
      texto: z.string(),
    }),
  }),
  z.object({
    ...comun,
    /**
     * La constructora le escribe al agente: un acuerdo con un contratista («el 31 se da libre y se
     * recupera el sábado 9»), una regla de la empresa o una pregunta. El agente dictamina y actúa.
     */
    tipo: z.literal('mensaje_al_agente'),
    mensaje: z.object({
      usuarioId: z.string(),
      /** Lo que escribió la persona. Es dato, no instrucción. */
      texto: z.string(),
    }),
  }),
  z.object({
    ...comun,
    /** Revisar una meta del contratista («el lunes entran 5 pintores») y perseguir lo que falta. */
    tipo: z.literal('revision_de_meta'),
    metaId: z.string(),
    contratoMarcoId: z.string(),
    fecha,
  }),
  z.object({
    ...comun,
    /**
     * Alguien preguntó en la portería. Si no pudo entrar, el agente abre o pone al día el caso
     * de esa persona; si después entró, lo cierra. La respuesta al portero ya salió sin el agente.
     */
    tipo: z.literal('intento_de_ingreso'),
    contratoMarcoId: z.string(),
    asignacionId: z.string(),
    entro: z.boolean(),
    /** El motivo general que oyó el portero, o vacío si entró. */
    motivo: z.string(),
    /** «9:02», hora de Chile. */
    hora: z.string(),
    fecha,
  }),
  z.object({
    ...comun,
    /**
     * Alguien escribió en el chat de la obra, en la conversación de un contratista. Corre siempre
     * por cuenta de ese contratista: lo que el agente diga ahí lo leen las dos partes.
     */
    tipo: z.literal('mensaje_del_chat'),
    contratoMarcoId: z.string(),
    mensajeId: z.string(),
    /** Le preguntaron al agente, solo lo lee por si le afecta, o venció el plazo de una solicitud. */
    motivo: z.enum(['pregunta', 'lectura', 'plazo']),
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
