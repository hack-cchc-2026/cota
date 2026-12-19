import { z } from 'zod'

// Un dato que no está va como texto vacío, por el límite de campos anulables de la API.
const cita = {
  pagina: z.int().describe('Página del documento, contando desde 1'),
  texto: z.string().describe('Texto literal del documento de donde sale el dato'),
}
const monto = z.string().describe('En pesos, solo dígitos, o vacío si no está')

export const FilaMensual = z.object({
  nombre: z.string(),
  rut: z.string().describe('Tal como está escrito, o vacío si no está'),
  dias: z.string().describe('Días cotizados o trabajados del mes, solo dígitos, o vacío si no está'),
  monto: monto.describe(
    'En una planilla de cotizaciones, el total cotizado por la persona; en una de pago, lo que se le pagó. Solo dígitos, o vacío si no está',
  ),
  ilegibles: z
    .array(z.enum(['nombre', 'rut', 'dias', 'monto']))
    .describe('Datos que están escritos pero no se alcanzan a leer con seguridad'),
  ...cita,
})
export type FilaMensual = z.infer<typeof FilaMensual>

/** Lo que el lector saca de un papel del cierre de mes: F30-1, cotizaciones o pagos. */
export const FichaMensual = z.object({
  clase: z.enum(['f30_1', 'planilla_cotizaciones', 'planilla_pago', 'otro']),
  periodo: z.string().describe('Mes al que corresponde, como AAAA-MM, o vacío si no está'),
  empresa: z.string().describe('Empresa contratista o empleadora, o vacío'),
  empresaRut: z.string().describe('RUT de esa empresa, o vacío'),
  obra: z.string().describe('Obra o faena para la que se emite, o vacío si no la nombra'),
  encabezado: z.object(cita).describe('La parte que dice la empresa, el mes y la obra'),
  deudas: z
    .array(z.object({ monto, ...cita }))
    .describe('Deudas o reclamos pendientes que declara el documento. Vacía si dice que no hay'),
  filas: z.array(FilaMensual).describe('Una por trabajador, sin los totales'),
})
export type FichaMensual = z.infer<typeof FichaMensual>
