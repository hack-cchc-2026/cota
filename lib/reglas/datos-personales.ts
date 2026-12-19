import { z } from 'zod'
import { normalizar } from './texto'

// Qué datos de un trabajador recibe la constructora. El contratista es el empleador y ve los de su
// gente; la constructora solo necesita saber si cumplió. La tabla está en
// contenido/legal/datos-personales.json y la corrige el abogado; aquí está lo que la hace cumplir.

export const NivelDelMandante = z.enum([
  /** Recibe el dato. */
  'si',
  /** Recibe la conclusión («apto hasta junio»), nunca el dato. */
  'resultado',
  /** Solo de la persona afectada por una deuda, para calcular la retención o pagarla. */
  'solo_si_hay_deuda',
  'no',
])

export const PuestoDelMandante = z.enum(['administrador_obra', 'administrativo_obra', 'portero'])
export type PuestoDelMandante = z.infer<typeof PuestoDelMandante>

export const DatoPersonal = z.object({
  clave: z.string(),
  nombre: z.string(),
  mandante: NivelDelMandante,
  /** Qué puestos de la constructora lo reciben: cada uno, solo lo de su función. */
  ven: z.array(PuestoDelMandante),
  /** Lo que sí se le cuenta, o por qué vía. */
  recibe: z.string(),
  porque: z.string(),
  fundamento: z.string(),
  por_confirmar: z.boolean(),
})
export type DatoPersonal = z.infer<typeof DatoPersonal>
export const DatosPersonales = z.object({ datos: z.array(DatoPersonal).min(1) })

// Se buscan en el texto normalizado: mayúsculas y sin tildes. Son señales de que va el dato, no de
// que se nombra el papel: «falta la planilla de la AFP» pasa y «cotiza en AFP Habitat» no.
const SENALES: Record<string, RegExp[]> = {
  contacto: [
    /[\w.+-]+@[\w-]+\.[A-Z]{2,}/,
    /(?<![\d$.])(?:\+?56[\s-]?)?9[\s-]?\d{4}[\s-]?\d{4}(?![\d-]|\.\d)/,
    /\bDOMICILIO (?:DEL TRABAJADOR|DE LA TRABAJADORA|PARTICULAR)\b/,
  ],
  cuenta_bancaria: [/\bCUENTA (?:RUT|VISTA|CORRIENTE|DE AHORRO|BANCARIA)\b/],
  salud: [/\bDIAGNOSTIC/, /\bEMBARAZ/, /\b(?:PADECE|SUFRE)\b/],
  origen_y_familia: [
    /\bNACIONALIDAD\b/,
    /\bMIGRATORI/,
    /\bFECHA DE NACIMIENTO\b/,
    /\bNACI(?:O|DO|DA) EL\b/,
    /\bESTADO CIVIL\b/,
    /\bTIENE \d{1,2} ANOS\b/,
  ],
  afiliacion_y_descuentos: [/\bSINDICA/, /\bPENSION(?:ES)? DE ALIMENTOS\b/],
  prevision: [/\bAFP (?:CAPITAL|CUPRUM|HABITAT|MODELO|PLANVITAL|PROVIDA|UNO)\b/, /\bFONASA\b/, /\bISAPRE\b/],
  sueldo: [/\b(?:SUELDO|REMUNERACION|SALARIO)\b[^.;]{0,40}\$\s?\d/, /\b(?:GANA|LE PAGAN)\b[^.;]{0,20}\$\s?\d/],
}

/** La tabla como la ve un puesto: lo que no es de su función queda en «no». */
export function tablaPara(puesto: PuestoDelMandante, tabla: DatoPersonal[]): DatoPersonal[] {
  return tabla.map((d) =>
    d.ven.includes(puesto) || d.mandante === 'no'
      ? d
      : { ...d, mandante: 'no', recibe: 'No es de su función: lo ve otra persona de la constructora' },
  )
}

/**
 * Los datos de un trabajador que un texto para la constructora lleva de más. Vacío si puede salir.
 * Con `hayDeuda`, se aceptan los que sirven para calcular la retención y pagarla.
 */
export function datosDeMas(texto: string, tabla: DatoPersonal[], { hayDeuda = false } = {}): DatoPersonal[] {
  const buscado = normalizar(texto)
  return tabla.filter(
    ({ clave, mandante }) =>
      mandante !== 'si' &&
      !(mandante === 'solo_si_hay_deuda' && hayDeuda) &&
      (SENALES[clave] ?? []).some((senal) => senal.test(buscado)),
  )
}

/** La tabla contada al modelo, en pocas líneas. Es la misma que hace cumplir el código. */
export function reglaDeDatos(tabla: DatoPersonal[]): string {
  const de = (nivel: DatoPersonal['mandante']) => tabla.filter((d) => d.mandante === nivel)
  const conLoQueRecibe = (d: DatoPersonal) => `${d.nombre}: ${d.recibe}.`
  return [
    '# Datos personales del trabajador',
    'La constructora no es el empleador: recibe solo lo necesario para comprobar que el contratista cumplió, proteger a la gente en la obra y, si hay deuda, pagarla. Vale para todo texto que ella lea, también los títulos y los pasos de un caso.',
    `- Puede ir: ${de('si').map((d) => d.nombre).join('; ')}.`,
    ...de('resultado').map((d) => `- Solo la conclusión. ${conLoQueRecibe(d)}`),
    ...de('solo_si_hay_deuda').map((d) => `- Solo si hay una deuda. ${conLoQueRecibe(d)}`),
    ...de('no').map((d) => `- Nunca. ${conLoQueRecibe(d)}`),
    'Si la constructora pide un dato que no le corresponde, no lo des: dile qué sí le puedes contar y que el resto lo tiene el empleador. Nombra solo a quienes tienen un problema. Al contratista háblale solo de su gente, y pídele el papel o el dato que falta, nunca el diagnóstico ni un papel de más. A un trabajador cuéntale solo lo suyo.',
    'No digas que la constructora no puede pedir algo porque es ilegal: di que la plataforma no lo entrega.',
  ].join('\n')
}
