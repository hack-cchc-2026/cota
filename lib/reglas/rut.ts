function digitoVerificador(cuerpo: string): string {
  let suma = 0
  let factor = 2
  for (const digito of [...cuerpo].reverse()) {
    suma += Number(digito) * factor
    factor = factor === 7 ? 2 : factor + 1
  }
  const resto = 11 - (suma % 11)
  return resto === 11 ? '0' : resto === 10 ? 'K' : String(resto)
}

/** Devuelve el RUT como «12345678-5», o null si no es válido. */
export function formatearRut(rut: string): string | null {
  const partes = /^0*([1-9]\d{0,7})([\dK])$/.exec(rut.toUpperCase().replace(/[.\s\-‐‑–]/g, ''))
  if (!partes) return null
  const [, cuerpo, digito] = partes
  return digitoVerificador(cuerpo!) === digito ? `${cuerpo}-${digito}` : null
}
