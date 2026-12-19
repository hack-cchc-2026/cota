import { fechaLarga } from './fechas'

// Quién le puede traer un problema al mandante más adelante, antes de que llegue el cierre de mes.
// Junta por persona lo que ya consta y sigue sin corregirse. No calcula plata ni dice qué diría la
// ley: cuenta qué falta y desde cuándo. Qué hacer lo decide el administrador de obra.

export type SenalDeRiesgo =
  /** Tiene días marcados y su ingreso sigue sin aprobarse. */
  | { clase: 'trabaja_sin_ingreso'; dias: number; desde: string }
  /** Trabaja y su contrato o sus papeles siguen observados. */
  | { clase: 'papeles_por_corregir'; regla: string; grave: boolean; desde: string }
  | { clase: 'sin_cotizar'; dias: number | null; mes: string | null; desde: string }
  | { clase: 'sin_pagar'; dias: number | null; mes: string | null; desde: string }
  | { clase: 'papel_vencido'; papel: 'contrato_trabajo' | 'examen_altura' | 'permiso_trabajo'; desde: string }
  /** Dijo que un día suyo no calza y nadie le ha respondido. */
  | { clase: 'reclamo_sin_respuesta'; dias: number; desde: string }

export type PersonaConSenales = { nombre: string; contratista: string; senales: SenalDeRiesgo[] }
export type PersonaEnRiesgo = { nombre: string; contratista: string; peso: number; desde: string; motivos: string[] }

const PAPEL = {
  contrato_trabajo: 'su contrato venció',
  examen_altura: 'su examen de altura venció',
  permiso_trabajo: 'tiene un permiso vencido',
}

// La regla dice qué se revisó; aquí, qué falta, sin cifras del contrato.
const POR_CORREGIR: [RegExp, string][] = [
  [/firma/, 'a su contrato le falta una firma'],
  [/lugar|traslado/, 'su contrato no calza con esta obra'],
  [/funcion|faena/, 'la función de su contrato no calza con su faena'],
  [/legajo/, 'le faltan papeles de ingreso'],
  [/fecha|vigente/, 'las fechas de su contrato no calzan'],
]

const cuantosDias = (n: number) => (n === 1 ? '1 día' : `${n} días`)
const delMes = (mes: string | null) => (mes ? ` en ${mes}` : '')

function motivo(s: SenalDeRiesgo): string {
  switch (s.clase) {
    case 'trabaja_sin_ingreso':
      return `tiene ${cuantosDias(s.dias)} ${s.dias === 1 ? 'marcado' : 'marcados'} y su ingreso sigue sin aprobar`
    case 'papeles_por_corregir':
      return POR_CORREGIR.find(([patron]) => patron.test(s.regla))?.[1] ?? 'su contrato tiene algo por corregir'
    case 'sin_cotizar':
      return s.dias ? `${s.dias === 1 ? 'falta' : 'faltan'} ${cuantosDias(s.dias)} por cotizar${delMes(s.mes)}` : `tiene días sin cotizar${delMes(s.mes)}`
    case 'sin_pagar':
      return s.dias ? `${s.dias === 1 ? 'falta' : 'faltan'} ${cuantosDias(s.dias)} por pagar${delMes(s.mes)}` : `tiene días sin pagar${delMes(s.mes)}`
    case 'papel_vencido':
      return PAPEL[s.papel]
    case 'reclamo_sin_respuesta':
      return `dijo que ${s.dias === 1 ? 'un día suyo no calza' : `${s.dias} días suyos no calzan`} y nadie le ha respondido`
  }
}

function peso(s: SenalDeRiesgo): number {
  if (s.clase === 'reclamo_sin_respuesta') return 1
  if (s.clase === 'papel_vencido') return 2
  if (s.clase === 'papeles_por_corregir') return s.grave ? 3 : 2
  return 3
}

/** Primero quien más acumula; a igualdad, lo que lleva más tiempo. */
export function enRiesgoTemprano(personas: PersonaConSenales[]): PersonaEnRiesgo[] {
  return personas
    .filter((p) => p.senales.length > 0)
    .map(({ nombre, contratista, senales }) => {
      const orden = senales.toSorted((a, b) => peso(b) - peso(a) || a.desde.localeCompare(b.desde))
      return {
        nombre,
        contratista,
        peso: senales.reduce((total, s) => total + peso(s), 0),
        desde: senales.map((s) => s.desde).toSorted()[0]!,
        motivos: [...new Set(orden.map(motivo))],
      }
    })
    .toSorted((a, b) => b.peso - a.peso || a.desde.localeCompare(b.desde) || a.nombre.localeCompare(b.nombre, 'es'))
}

const MAXIMO = 5

/** La sección del parte, o null si no hay nadie. Va sin montos: el parte lo lee toda la constructora. */
export function explicarRiesgoTemprano(personas: PersonaEnRiesgo[]): string | null {
  if (personas.length === 0) return null
  const lineas = personas.slice(0, MAXIMO).map((p) => `- ${p.nombre} (${p.contratista}): ${p.motivos.join('; ')}. Desde el ${fechaLarga(p.desde)}.`)
  const demas = personas.length - MAXIMO
  return [
    'Le puede traer un problema más adelante si no se corrige:',
    ...lineas,
    ...(demas > 0 ? [`- Y ${demas === 1 ? '1 persona' : `${demas} personas`} más.`] : []),
    'Conviene hablarlo con el contratista antes del próximo cierre de mes.',
  ].join('\n')
}
