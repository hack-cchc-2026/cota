import type { CampoDeTrabajador, Cita, FichaTrabajador } from '../tipos'

type Leido = { documentoId: string; ficha: FichaTrabajador }
export type DatoVigente = { valor: string; cita: Cita }

/** Un anexo solo cambia el contrato si lo firmaron los dos. */
export const firmadoPorLosDos = (ficha: FichaTrabajador) =>
  (['trabajador', 'empleador'] as const).every((quien) =>
    ficha.firmas.some((f) => f.quien === quien && f.presente),
  )

/**
 * Lo que rige hoy entre el trabajador y su empleador: el último contrato con los cambios de sus
 * anexos firmados. Los documentos vienen del más nuevo al más antiguo.
 */
export function contratoVigente(leidos: Leido[]) {
  const contrato = leidos.find(({ ficha }) => ficha.tipo === 'contrato_trabajo')
  const anexos = leidos.filter(({ ficha }) => ficha.tipo === 'anexo' && firmadoPorLosDos(ficha))
  const documentos = contrato ? [...anexos, contrato] : anexos

  const dato = (campo: CampoDeTrabajador): DatoVigente | null => {
    for (const { documentoId, ficha } of documentos) {
      const encontrado = ficha.datos.find((d) => d.campo === campo)
      if (!encontrado) continue
      const { valor, pagina, texto } = encontrado
      return { valor, cita: { clase: 'cita', documentoId, pagina, texto } }
    }
    return null
  }
  const campos = new Set(documentos.flatMap(({ ficha }) => ficha.datos.map((d) => d.campo)))
  return {
    dato,
    /** Todos los datos que rigen, para redactar sin inventar. null si no hay ningún papel que cuente. */
    datos:
      documentos.length > 0
        ? Object.fromEntries([...campos].map((campo) => [campo, dato(campo)!.valor]))
        : null,
  }
}
