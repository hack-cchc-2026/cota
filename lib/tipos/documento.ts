import { z } from 'zod'

export const TIPOS_DE_DOCUMENTO = [
  'contrato_marco',
  'contrato_trabajo',
  'anexo',
  'papel_legajo',
  'otro',
] as const

export const CAMPOS_DE_TRABAJADOR = [
  'empleador_nombre',
  'empleador_rut',
  'trabajador_nombre',
  'trabajador_rut',
  'funcion',
  'lugar',
  'fecha_documento',
  'fecha_inicio',
  'fecha_termino',
  'plazo',
  'remuneracion',
  'forma_pago',
  'jornada',
  'contenido',
] as const

export const CAMPOS_DE_MARCO = [
  'mandante_nombre',
  'mandante_rut',
  'contratista_nombre',
  'contratista_rut',
  'obra',
  'direccion_obra',
  'faena',
  'fecha_inicio',
  'fecha_termino',
  'condiciones_pago',
  'horario_obra',
  'alcance_faena',
  'incluye_precio',
  'entrega_terreno',
  'monto',
  'modalidad',
  'anticipo',
  'documentos_estado_pago',
  'retenciones',
  'multas',
  'termino_anticipado',
] as const

export const FIRMANTES = ['trabajador', 'empleador', 'mandante', 'contratista', 'otro'] as const

const cita = {
  pagina: z.int().describe('Página del documento, contando desde 1'),
  texto: z.string().describe('Texto literal del documento de donde sale el dato, sin corregir'),
}

const valor = z
  .string()
  .describe(
    'Valor leído. Fechas como AAAA-MM-DD; montos en pesos, solo dígitos; el plazo, la jornada y el horario tal como están escritos',
  )

const firma = z.object({
  quien: z.enum(FIRMANTES),
  presente: z.boolean().describe('false si está el espacio para firmar pero sin firma'),
  pagina: cita.pagina,
})

const acreditacion = {
  favorable: z
    .enum(['si', 'no', 'no_dice'])
    .describe('En un examen, si el resultado es apto. En un permiso, si autoriza a trabajar'),
  hasta: z.string().describe('Último día de vigencia, como AAAA-MM-DD, o vacío si no está'),
  pagina: cita.pagina,
  texto: z.string().describe('Solo las palabras que dicen la vigencia, o vacío'),
}

/** Un papel que vale hasta una fecha: el examen de altura física o el permiso de trabajo. */
export const Acreditacion = z.object({
  tipo: z.enum(['examen_altura', 'permiso_trabajo']),
  ...acreditacion,
})
export type Acreditacion = z.infer<typeof Acreditacion>

// Los datos van en una lista, y no como campos que pueden ser null, porque la API acepta como
// máximo 16 campos anulables por esquema. Un dato que no está en el documento no se incluye.
export const FichaTrabajador = z.object({
  tipo: z.enum(TIPOS_DE_DOCUMENTO),
  titulo: z.string().describe('Título del documento tal como está escrito'),
  datos: z.array(z.object({ campo: z.enum(CAMPOS_DE_TRABAJADOR), valor, ...cita })),
  firmas: z.array(firma),
  ilegibles: z
    .array(z.enum(CAMPOS_DE_TRABAJADOR))
    .describe('Datos que están en el documento pero no se alcanzan a leer'),
  /** Solo la conclusión: la fecha de nacimiento no se guarda. */
  cumpleEdadMinima: z.boolean().optional(),
  /** Hay que pedirle un permiso de trabajo vigente. No se guarda por qué. */
  exigePermiso: z.boolean().optional(),
  acredita: Acreditacion.optional(),
})
export type FichaTrabajador = z.infer<typeof FichaTrabajador>

/** Lo que devuelve el lector. No se guarda: agente/resguardo.ts lo reduce a FichaTrabajador. */
export const LecturaDeTrabajador = FichaTrabajador.omit({
  cumpleEdadMinima: true,
  exigePermiso: true,
  acredita: true,
}).extend({
  nacimiento: z
    .string()
    .describe('Fecha de nacimiento del trabajador, como AAAA-MM-DD, o vacío si no está'),
  identificacion: z
    .enum(['cedula', 'pasaporte_o_rut_provisorio', 'no_dice'])
    .describe('Con qué se identifica el trabajador'),
  acredita: z
    .object({
      tipo: z.enum(['examen_altura', 'permiso_trabajo', 'antecedentes', 'ninguno']),
      ...acreditacion,
    })
    .describe(
      'Si el documento es un examen de altura física, un permiso para trabajar en Chile o un certificado de antecedentes. Si no, ninguno',
    ),
})
export type LecturaDeTrabajador = z.infer<typeof LecturaDeTrabajador>

export const FichaContratoMarco = z.object({
  tipo: z.enum(TIPOS_DE_DOCUMENTO),
  titulo: z.string().describe('Título del documento tal como está escrito'),
  datos: z.array(z.object({ campo: z.enum(CAMPOS_DE_MARCO), valor, ...cita })),
  condiciones: z
    .array(z.object({ resumen: z.string(), ...cita }))
    .describe('Otras cláusulas que obligan al contratista respecto de sus trabajadores'),
  firmas: z.array(firma),
  ilegibles: z
    .array(z.enum(CAMPOS_DE_MARCO))
    .describe('Datos que están en el documento pero no se alcanzan a leer'),
})
export type FichaContratoMarco = z.infer<typeof FichaContratoMarco>

/** El contrato marco con sus anexos. Lo que viene de un anexo dice de qué documento salió. */
export type ReglasDelMarco = Omit<FichaContratoMarco, 'datos' | 'condiciones'> & {
  datos: (FichaContratoMarco['datos'][number] & { documentoId?: string })[]
  condiciones: (FichaContratoMarco['condiciones'][number] & { documentoId?: string })[]
}

export type TipoDeDocumento = (typeof TIPOS_DE_DOCUMENTO)[number]
export type CampoDeTrabajador = (typeof CAMPOS_DE_TRABAJADOR)[number]
export type CampoDeMarco = (typeof CAMPOS_DE_MARCO)[number]
export type Firmante = (typeof FIRMANTES)[number]
