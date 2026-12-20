import type { CasoConcreto, CasoParecido, MotivoDeCostas } from './tipos'

/** Con qué se buscan juicios parecidos. El buscador exige todas las palabras, así que van pocas. */
export function consultaDelCaso({ cotizaciones, sueldos, sinCertificado }: CasoConcreto): string {
  return [
    'subcontratación',
    cotizaciones && 'cotizaciones',
    sueldos && 'remuneraciones',
    sinCertificado && 'información',
    'costas',
  ]
    .filter(Boolean)
    .join(' ')
}

const SIN_CONDENA =
  /sin costas|sus (propias |respectivas )?costas|no (se )?(le |les |la |las )?conden\w* (en|al pago de las?) costas|exim\w+ .{0,60}costas|absuelv\w+ .{0,40}costas|no .{0,30}conden\w+ en costas/i
const CON_CONDENA = /con costas|conden\w+ .{0,120}costas|costas,? .{0,80}(regul|tas)\w+/i

/**
 * Qué dijo el tribunal sobre las costas y por qué, leído por código del texto del fallo. Vale la
 * última frase que las nombra, porque la decisión va al final. Si no se entiende, lo dice.
 */
export function leerCostas(texto: string): Pick<CasoParecido, 'costas' | 'motivos' | 'criterio'> {
  const limpio = texto.replace(/\s+/g, ' ')
  // «S.A.», «N°» y «$1.000.000» no terminan una frase: se corta solo antes de una frase nueva.
  const frases = limpio.split(/(?<=[a-záéíóúñ0-9)"”][.;])\s+(?=[A-ZÁÉÍÓÚ])/)
  const frase = frases.findLast((f) => /\bcostas\b/i.test(f) && (SIN_CONDENA.test(f) || CON_CONDENA.test(f)))
  if (!frase) return { costas: 'no_se_lee', motivos: [], criterio: null }
  const motivos: MotivoDeCostas[] = []
  const vencida = /(total|completa|íntegra)mente vencid/i
  if (new RegExp(`(no|ningun\\w*|sin) .{0,60}${vencida.source}`, 'i').test(frase)) motivos.push('gano_en_parte')
  else if (vencida.test(frase)) motivos.push('perdio_todo')
  if (/motivos? plausibles?|fundamentos? plausibles?/i.test(frase)) {
    motivos.push(/(no|sin|carec\w+|ausencia) .{0,50}(motivos?|fundamentos?) plausibles?/i.test(frase) ? 'sin_motivo_plausible' : 'con_motivo_plausible')
  }
  return {
    costas: SIN_CONDENA.test(frase) ? 'sin_condena' : 'hubo_condena',
    motivos,
    criterio: frase.length > 590 ? null : frase.trim(),
  }
}
