import { sumarDias } from './calendario'

// Lo que mira el parte de la mañana. Todo esto es código: qué vence, cuándo y si la faena sigue.
// El modelo recibe las situaciones ya clasificadas y decide cómo contarlas y qué redactar.

/** Hasta cuántos días adelante mira el parte. */
export const HORIZONTE_DEL_PARTE = 10

/** Días de trabajo seguidos sin marcar que abren un caso de ausencias. */
export const AUSENCIAS_QUE_PREOCUPAN = 2

export type FechaCitada = {
  fecha: string
  documentoId: string
  pagina: number
  texto: string
}

export type TrabajadorDelParte = {
  asignacionId: string
  nombre: string
  /** Hasta cuándo dice su contrato (o el último anexo que lo prorroga), si lo dice. */
  contrato: FechaCitada | null
  /** Papeles del legajo con vigencia: examen de altura, permiso de trabajo. */
  papeles: (FechaCitada & { papel: string })[]
  /** Días en que vino, AAAA-MM-DD. Basta el último: la racha de ausencias parte después de él. */
  diasMarcados: string[]
  /** Días con permiso, vacaciones, licencia o falta justificada: no cuentan como ausencia. */
  diasJustificados?: string[]
  /** Cuántos anexos ya prorrogaron el contrato. */
  prorrogasPrevias?: number
  /** Fecha de inicio del contrato original, AAAA-MM-DD. */
  inicio?: string | null
  /** Si el contrato es por obra o faena (no a plazo fijo). */
  porObra?: boolean
}

/**
 * Por qué no se propone un anexo de prórroga, aunque la faena siga. Código del Trabajo art. 159
 * n.º 4: el plazo fijo no puede exceder de un año; la segunda renovación lo transforma en
 * indefinido, igual que seguir trabajando después del vencimiento con conocimiento del empleador.
 * Un contrato por obra o faena termina con la conclusión de la obra (art. 159 n.º 5), no por fecha.
 * POR CONFIRMAR CON EL ABOGADO: el tope de dos años para profesionales y técnicos no se revisa aquí.
 * Ver contenido/legal/revisiones/2026-12-19-desvinculacion-y-prorroga.md.
 */
export type LimiteDeProrroga = 'segunda_renovacion' | 'pasa_de_un_ano' | 'contrato_por_obra'

export function limiteDeProrroga(t: TrabajadorDelParte, prorrogarHasta: string): LimiteDeProrroga | null {
  if (t.porObra) return 'contrato_por_obra'
  if ((t.prorrogasPrevias ?? 0) >= 1) return 'segunda_renovacion'
  // Un año desde el inicio: hasta la víspera del mismo día del año siguiente.
  if (t.inicio && /^\d{4}-\d{2}-\d{2}$/.test(t.inicio)) {
    const unAno = sumarDias(`${Number(t.inicio.slice(0, 4)) + 1}${t.inicio.slice(4)}`, -1)
    if (prorrogarHasta > unAno) return 'pasa_de_un_ano'
  }
  return null
}

export type MarcoDelParte = {
  /** Hasta cuándo sigue la faena según el contrato marco. */
  termino: FechaCitada | null
}

export type Situacion =
  | {
      tipo: 'contrato_por_vencer' | 'termino_de_contrato'
      clave: string
      asignacionId: string
      nombre: string
      vence: string
      faltan: number
      contrato: FechaCitada
      /** Hasta cuándo sigue la faena. Con prórroga, es la fecha que propone el anexo. */
      faenaHasta: FechaCitada | null
      /** Si no corresponde proponer prórroga aunque la faena siga, por qué. */
      limiteLegal: LimiteDeProrroga | null
    }
  | {
      tipo: 'papel_por_vencer'
      clave: string
      asignacionId: string
      nombre: string
      papel: string
      vence: string
      faltan: number
      documento: FechaCitada
    }
  | {
      tipo: 'ausencias_repetidas'
      clave: string
      asignacionId: string
      nombre: string
      /** Los días de trabajo seguidos en que no marcó, del más antiguo al más nuevo. */
      dias: string[]
      ultimoDiaMarcado: string | null
    }

const UN_DIA = 86_400_000
const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / UN_DIA)

/**
 * Las situaciones de los próximos días. `diasConAsistencia` son los días de trabajo de la obra en
 * que llegó asistencia, del más antiguo al más nuevo: sin asistencia no se puede decir que alguien
 * faltó.
 */
export function situacionesDelParte({
  hoy,
  marco,
  trabajadores,
  diasConAsistencia,
  horizonte = HORIZONTE_DEL_PARTE,
}: {
  hoy: string
  marco: MarcoDelParte
  trabajadores: TrabajadorDelParte[]
  diasConAsistencia: string[]
  horizonte?: number
}): Situacion[] {
  const limite = sumarDias(hoy, horizonte)
  const dentro = (fecha: string) => fecha >= hoy && fecha <= limite
  const situaciones: Situacion[] = []

  for (const t of trabajadores) {
    const { contrato } = t
    if (contrato && dentro(contrato.fecha)) {
      // Si la faena sigue después del contrato, se prorroga; si termina ese día o antes, se avisa
      // el término. Sin fecha de término de la faena no se puede afirmar que siga.
      const sigue = marco.termino !== null && marco.termino.fecha > contrato.fecha
      const tipo = sigue ? 'contrato_por_vencer' : 'termino_de_contrato'
      situaciones.push({
        tipo,
        clave: `${tipo}:${t.asignacionId}:${contrato.fecha}`,
        asignacionId: t.asignacionId,
        nombre: t.nombre,
        vence: contrato.fecha,
        faltan: diasEntre(hoy, contrato.fecha),
        contrato,
        faenaHasta: marco.termino,
        limiteLegal: sigue && marco.termino ? limiteDeProrroga(t, marco.termino.fecha) : null,
      })
    }
    for (const papel of t.papeles) {
      if (!dentro(papel.fecha)) continue
      situaciones.push({
        tipo: 'papel_por_vencer',
        clave: `papel_por_vencer:${t.asignacionId}:${papel.documentoId}:${papel.fecha}`,
        asignacionId: t.asignacionId,
        nombre: t.nombre,
        papel: papel.papel,
        vence: papel.fecha,
        faltan: diasEntre(hoy, papel.fecha),
        documento: papel,
      })
    }
    // Después de su último día de contrato nadie lo espera: no es una ausencia.
    const faltas = ausenciasSeguidas(diasConAsistencia, t.diasMarcados, hoy).filter(
      (dia) => (!contrato || dia <= contrato.fecha) && !t.diasJustificados?.includes(dia),
    )
    if (faltas.length >= AUSENCIAS_QUE_PREOCUPAN) {
      const ultimo = [...t.diasMarcados].sort().at(-1) ?? null
      situaciones.push({
        tipo: 'ausencias_repetidas',
        // Una racha nueva, después de volver a marcar, es otro caso.
        clave: `ausencias_repetidas:${t.asignacionId}:${faltas[0]}`,
        asignacionId: t.asignacionId,
        nombre: t.nombre,
        dias: faltas,
        ultimoDiaMarcado: ultimo,
      })
    }
  }
  return situaciones.sort(
    (a, b) => urgencia(a) - urgencia(b) || a.nombre.localeCompare(b.nombre, 'es'),
  )
}

const urgencia = (s: Situacion) => ('faltan' in s ? s.faltan : 0)

/** Los últimos días con asistencia, seguidos y antes de hoy, en que la persona no marcó. */
export function ausenciasSeguidas(
  diasConAsistencia: string[],
  diasMarcados: string[],
  hoy: string,
): string[] {
  const marco = new Set(diasMarcados)
  const faltas: string[] = []
  for (const dia of [...diasConAsistencia].sort().reverse()) {
    if (dia >= hoy) continue
    if (marco.has(dia)) break
    faltas.unshift(dia)
  }
  // Quien nunca marcó todavía no empieza a trabajar: no es una ausencia.
  return diasMarcados.length === 0 ? [] : faltas
}
