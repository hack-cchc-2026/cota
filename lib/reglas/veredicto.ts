import type { Estado, Hallazgo } from '../tipos'

export function estadoSegun(hallazgos: Pick<Hallazgo, 'gravedad'>[]): Estado {
  if (hallazgos.some((h) => h.gravedad === 'no_apto')) return 'no_apto'
  return hallazgos.length > 0 ? 'observado' : 'apto'
}
