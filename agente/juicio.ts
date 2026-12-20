import { citaExiste, empiezaPorLoQueCumple, REGLAS_FIJAS, type ResultadoDeReglas } from '../lib/reglas'
import type { FichaContratoMarco, FichaTrabajador, Hallazgo } from '../lib/tipos'

export type Fichas = Map<string, FichaTrabajador | FichaContratoMarco>

export type Juicio = {
  regla: string
  conclusion: 'cumple' | 'observado' | 'no_apto'
  descripcion: string
  citas: { documentoId: string; pagina: number; texto: string }[]
}

const RESUELTAS_POR_CODIGO: readonly string[] = REGLAS_FIJAS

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
  const dichoPorElCodigo = new Set<string>(fijas.pendientes.filter((p) => p.problema).map((p) => p.regla))
  for (const { regla, conclusion, descripcion, citas } of juicios) {
    if (RESUELTAS_POR_CODIGO.includes(regla) && !pendientes.has(regla)) {
      problemas.push(`${regla} ya la resolvió el código: quítala de tus juicios.`)
    }
    if (conclusion !== 'cumple' && !dichoPorElCodigo.has(regla) && empiezaPorLoQueCumple(descripcion)) {
      problemas.push(
        `${regla}: la descripción empieza por lo que cumple. Escríbela de nuevo diciendo solo lo que falta o no calza.`,
      )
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
  const delModelo = juicios.flatMap(({ regla, conclusion, descripcion: escrita, citas }): Hallazgo[] => {
    if (conclusion === 'cumple') return []
    // Si el código sabe decir qué no calza, esa frase es la descripción: el modelo solo juzga.
    const descripcion = fijas.pendientes.find((p) => p.regla === regla)?.problema ?? escrita
    const evidencias = citas.map((cita) => ({ clase: 'cita' as const, ...cita }))
    return [
      { origen: 'modelo', regla, gravedad: conclusion, descripcion, evidencias, arreglo: null },
    ]
  })
  return [...fijas.hallazgos, ...delModelo]
}
