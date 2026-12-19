import type { Acreditacion } from '../tipos'
import { normalizar } from './texto'

// Los dos papeles que se exigen según el caso, de agente/instrucciones/05-documentos-de-ingreso.md.
// Falta que legal confirme qué faenas exigen el examen y qué documentos acreditan el permiso.
export const PAPELES_SEGUN_EL_CASO = [
  {
    tipo: 'examen_altura',
    nombre: 'Examen de altura física vigente',
    formas: ['altura física', 'examen de altura', 'trabajo en altura'],
  },
  {
    tipo: 'permiso_trabajo',
    nombre: 'Permiso de trabajo vigente',
    formas: ['permiso de trabajo', 'permiso para trabajar', 'visa'],
  },
] as const
export type PapelSegunElCaso = (typeof PAPELES_SEGUN_EL_CASO)[number]

const EN_ALTURA = /\b(FACHADAS?|ANDAMIOS?|ALTURAS?|PLATAFORMAS?|VERTICALES|COLGANTES?)\b/

/** Si la función, tal como está escrita, es de una faena en altura. */
export const esEnAltura = (funcion: string) => EN_ALTURA.test(normalizar(funcion))

export type Acreditado = { documentoId: string; acredita: Acreditacion }

/** Entre varios del mismo tipo vale el que sirve por más tiempo. */
export function elegirAcreditacion(
  papeles: Acreditado[],
  tipo: PapelSegunElCaso['tipo'],
): Acreditado | null {
  const suyos = papeles.filter((p) => p.acredita.tipo === tipo)
  const peso = ({ acredita }: Acreditado) =>
    `${acredita.favorable === 'si' ? 1 : 0}${acredita.hasta || '0000-00-00'}`
  return suyos.sort((a, b) => peso(b).localeCompare(peso(a)))[0] ?? null
}
