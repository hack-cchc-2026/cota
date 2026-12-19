import { z } from 'zod'

// La carpeta completa: el contratista sube de una vez los archivos de su gente, mezclados. El
// lector dice qué es cada uno y de quién (con la cita del RUT); el código lo asigna por RUT.

/** Lo que el agente deja en cada archivo de la carpeta: qué es, de quién y por qué. */
export const ClasificacionDeArchivo = z.object({
  tipo: z.enum(['contrato_trabajo', 'anexo', 'papel_legajo', 'otro']),
  /** Código del papel: derecho_a_saber, elementos_de_proteccion_personal, reglamento_interno, examen_altura. */
  papel: z.string().nullable(),
  /** Si es de alguien que ya está en el contrato marco. */
  asignacionId: z.string().nullable(),
  /** Si es de alguien que no está en la lista: el agente no lo crea, lo propone. */
  trabajadorNuevo: z.object({ nombre: z.string(), rut: z.string() }).nullable(),
  /** Por qué lo asignó ahí, o por qué no pudo. */
  motivo: z.string(),
  /** De dónde leyó el RUT o el nombre. */
  cita: z.object({ pagina: z.int(), texto: z.string() }).nullable(),
})
export type ClasificacionDeArchivo = z.infer<typeof ClasificacionDeArchivo>

export const TrabajadorDeLaCarpeta = z.object({
  asignacionId: z.string().nullable(),
  nombre: z.string(),
  rut: z.string(),
  esNuevo: z.boolean(),
  documentos: z.array(z.string()),
  /** Códigos de los papeles que faltan, con `contrato_trabajo` si falta el contrato. */
  faltan: z.array(z.string()),
  vencidos: z.array(z.object({ documentoId: z.string(), papel: z.string(), hasta: z.iso.date() })),
  /** Completo, vigente y con veredicto apto. Nunca aprueba el ingreso: sigue siendo propuesta. */
  listoParaIngresar: z.boolean(),
  /** El veredicto de la revisión contra el contrato marco, o null si no se pudo revisar. */
  veredicto: z.enum(['apto', 'observado', 'no_apto']).nullable(),
  resumen: z.string(),
})
export type TrabajadorDeLaCarpeta = z.infer<typeof TrabajadorDeLaCarpeta>

export const ResultadoDeCarpeta = z.object({
  trabajadores: z.array(TrabajadorDeLaCarpeta),
  sinAsignar: z.array(z.object({ documentoId: z.string(), motivo: z.string() })),
  resumen: z.string(),
})
export type ResultadoDeCarpeta = z.infer<typeof ResultadoDeCarpeta>
