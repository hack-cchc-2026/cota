// El agente guarda en `cierre` un código (`se_resolvio`, `sin_ingreso`) o la frase de quien lo
// cerró. A la pantalla va siempre una frase: si es un código, la del último paso del caso.
export function textoDeCierre(cierre: string | null, pasos: { texto: string }[]): string | null {
  if (!cierre) return null;
  return /^[a-z_]+$/.test(cierre) ? (pasos.at(-1)?.texto ?? null) : cierre;
}
