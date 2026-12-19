import { citaExiste, type ResultadoDeReglas } from '../lib/reglas'
import type { FichaContratoMarco, FichaTrabajador, Hallazgo } from '../lib/tipos'

export type Fichas = Map<string, FichaTrabajador | FichaContratoMarco>

export type Juicio = {
  regla: string
  conclusion: 'cumple' | 'observado' | 'no_apto'
  descripcion: string
  citas: { documentoId: string; pagina: number; texto: string }[]
}

const REGLAS_FIJAS = [
  'tiene_contrato',
  'rut_valido',
  'fechas_en_plazo',
  'lugar_es_la_obra',
  'funcion_cubre_faena',
  'firmas_presentes',
  'legajo_completo',
]

function estaEnLaFicha(fichas: Fichas, cita: Juicio['citas'][number]): boolean {
  const ficha = fichas.get(cita.documentoId)
  if (!ficha) return false
  const leidas = [...ficha.datos, ...('condiciones' in ficha ? ficha.condiciones : [])]
  return leidas.some((l) => l.pagina === cita.pagina && citaExiste(l.texto, cita.texto))
}

/** Lo que impide aceptar los juicios del modelo. Vacío si se pueden registrar. */
export function problemasDe(
  juicios: Juicio[],
  fijas: ResultadoDeReglas,
  fichas: Fichas,
): string[] {
  const problemas: string[] = []
  const pendientes = new Set<string>(fijas.pendientes.map((p) => p.regla))

  for (const regla of pendientes) {
    if (!juicios.some((j) => j.regla === regla)) problemas.push(`Falta tu juicio sobre ${regla}.`)
  }
  for (const { regla, conclusion, citas } of juicios) {
    if (REGLAS_FIJAS.includes(regla) && !pendientes.has(regla)) {
      problemas.push(`${regla} ya la resolvió el código: quítala de tus juicios.`)
    }
    if (conclusion !== 'cumple' && citas.length === 0) {
      problemas.push(`${regla}: un hallazgo necesita al menos una cita.`)
    }
    for (const cita of citas) {
      if (!estaEnLaFicha(fichas, cita)) {
        problemas.push(`${regla}: la cita «${cita.texto}» no está en esa página de la ficha.`)
      }
    }
  }
  return problemas
}

/** Los hallazgos del código entran siempre, aunque el modelo no los mencione. */
export function reunirHallazgos(juicios: Juicio[], fijas: ResultadoDeReglas): Hallazgo[] {
  const delModelo = juicios.flatMap(({ regla, conclusion, descripcion, citas }): Hallazgo[] => {
    if (conclusion === 'cumple') return []
    const evidencias = citas.map((cita) => ({ clase: 'cita' as const, ...cita }))
    return [
      { origen: 'modelo', regla, gravedad: conclusion, descripcion, evidencias, arreglo: null },
    ]
  })
  return [...fijas.hallazgos, ...delModelo]
}
