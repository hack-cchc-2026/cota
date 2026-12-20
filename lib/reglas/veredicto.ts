import type { Estado, Hallazgo } from '../tipos'
import { normalizar } from './texto'

export function estadoSegun(hallazgos: Pick<Hallazgo, 'gravedad'>[]): Estado {
  if (hallazgos.some((h) => h.gravedad === 'no_apto')) return 'no_apto'
  return hallazgos.length > 0 ? 'observado' : 'apto'
}

// Lo que dice que algo está en regla, y lo que dice que no. Se miran sin tildes y en mayúsculas.
const CUMPLE = /\b(CAE|CAEN|QUEDA|QUEDAN|ESTA|ESTAN) DENTRO\b|\bNO PASAN? (EL|DEL) MAXIMO\b|\bCUMPLEN?\b|\bCALZAN?\b|\bCOINCIDEN?\b|\bESTAN? BIEN\b|\bEN REGLA\b/
const NO_CUMPLE = /\bNO (CUMPLE|CALZA|COINCIDE|CUBRE|DICE|TRAE|CORRESPONDE|HAY|TIENE|ESTA|SE)|\bFUERA\b|\bFALTA|\bSIN\b(?! (CONTAR )?(LA )?COLACION)|\bPERO\b|\bAUNQUE\b|\bEXCEDE|(?<!NO )\bPASAN? (EL|DEL) MAXIMO|\bMAS (QUE|DE)\b|\bVENCID|\bGENERICA/

/**
 * Un hallazgo dice primero lo que falta o no calza. Una descripción que empieza contando lo que
 * cumple se lee en la lista como si fuera el problema.
 */
export function empiezaPorLoQueCumple(descripcion: string): boolean {
  const primera = normalizar(descripcion.split(/(?<=[.;:])\s/)[0] ?? '')
  return CUMPLE.test(primera) && !NO_CUMPLE.test(primera)
}
