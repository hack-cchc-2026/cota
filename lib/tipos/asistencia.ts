import { z } from 'zod'

// Un dato que no está va como texto vacío, por el límite de campos anulables de la API.
const hora = z.string().describe('Hora como HH:MM en 24 horas, o vacío si no marcó')

export const FilaAsistencia = z.object({
  nombre: z.string(),
  rut: z.string().describe('Tal como está escrito, o vacío si no está'),
  entrada: hora.describe('Primera marca del día: entrada a la obra'),
  salida: hora.describe('Última marca del día: salida de la obra, no la salida a colación'),
  ilegibles: z
    .array(z.enum(['nombre', 'rut', 'entrada', 'salida']))
    .describe('Datos que están escritos pero no se alcanzan a leer con seguridad'),
  pagina: z.int().describe('Página del documento, contando desde 1'),
  texto: z.string().describe('La fila tal como está escrita, sin motivos médicos'),
})
export type FilaAsistencia = z.infer<typeof FilaAsistencia>

/** Lo que el lector saca del libro de asistencia o del archivo del control biométrico. */
export const FichaAsistencia = z.object({
  fecha: z.string().describe('Día de la hoja como AAAA-MM-DD, o vacío si no está'),
  empresa: z.string().describe('Empresa de la hoja, o vacío si no está o hay varias'),
  empresaRut: z.string().describe('RUT de la empresa de la hoja, o vacío'),
  filas: z.array(FilaAsistencia).describe('Una por persona, también las que no marcaron'),
})
export type FichaAsistencia = z.infer<typeof FichaAsistencia>
