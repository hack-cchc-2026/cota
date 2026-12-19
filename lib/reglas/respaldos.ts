import { z } from 'zod'
import { fechaConAno } from './fechas'

// Los documentos oficiales que respaldan lo que dice el agente. La lista está escrita en
// contenido/legal/respaldos.json y la confirma el abogado uno por uno: el agente no busca leyes por
// su cuenta, y lo que falta confirmar se cita diciéndolo.

export const Respaldo = z
  .object({
    clave: z.string(),
    /** Las reglas que sostiene: claves de desvinculacion.json y jornada.json, o un tema. */
    reglas: z.array(z.string()).min(1),
    /** A quién se le puede citar. De retenciones y de responsabilidad solo se habla con el mandante. */
    para: z.array(z.enum(['mandante', 'contratista'])).min(1),
    documento: z.string(),
    fecha: z.iso.date(),
    dice: z.string(),
    /** Hasta dónde llega el documento: se cita junto con él. */
    limite: z.string().nullable(),
    /** Lo que tiene que resolver el abogado. No se le muestra a nadie más. */
    pregunta: z.string(),
    enlace: z.url({ protocol: /^https$/ }),
    estado: z.enum(['por_confirmar', 'confirmado', 'descartado']),
    respuesta: z.object({ fecha: z.iso.date(), nota: z.string() }).nullable(),
  })
  .refine((r) => r.estado === 'por_confirmar' || r.respuesta !== null, {
    message: 'Al confirmar o descartar un respaldo se anota la respuesta del abogado con su fecha.',
  })
export type Respaldo = z.infer<typeof Respaldo>

export const Respaldos = z.object({
  respaldos: z.array(Respaldo),
  sin_respaldo: z.array(z.object({ regla: z.string(), falta: z.string() })),
})

/** Los que se le pueden citar a ese lado. Con `reglas`, solo los que sostienen alguna de esas. */
export function respaldosPara(lista: Respaldo[], lado: 'mandante' | 'contratista', reglas?: string[]): Respaldo[] {
  return lista.filter(
    (r) =>
      r.estado !== 'descartado' &&
      r.para.includes(lado) &&
      (!reglas || r.reglas.some((regla) => reglas.includes(regla))),
  )
}

export function fuenteDe(r: Respaldo): string {
  return `${r.documento}, del ${fechaConAno(r.fecha)}`
}

/** Qué dice, hasta dónde llega, si falta confirmarlo y dónde se lee completo. */
export function loQueDice(r: Respaldo): string {
  return [r.dice, r.limite, r.estado === 'por_confirmar' ? 'Por confirmar con el abogado.' : null, r.enlace]
    .filter(Boolean)
    .join(' ')
}

export function citar(r: Respaldo): string {
  return `${fuenteDe(r)}: ${loQueDice(r)}`
}
