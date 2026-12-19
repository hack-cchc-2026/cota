import { aplicarReglasFijas } from '../lib/reglas'
import { FichaTrabajador, type Hallazgo } from '../lib/tipos'
import { FAENAS, PAPELES_EXIGIDOS } from './contenido'
import { buscarAsignacion, type Contexto } from './contexto'
import type { Fichas } from './juicio'
import { reglasDelMarco } from './lecturas'

const SIN_CONTRATO: Hallazgo = {
  origen: 'codigo',
  regla: 'tiene_contrato',
  gravedad: 'no_apto',
  descripcion: 'No hay un contrato de trabajo legible en el legajo.',
  evidencias: [{ clase: 'ausencia', documentoId: null, falta: 'Contrato de trabajo' }],
  arreglo: {
    tipo: 'pedir_documento',
    resumen: 'Pedir al contratista el contrato de trabajo.',
    documentoId: null,
  },
}

export async function evaluar(contexto: Contexto, asignacionId: string) {
  const [asignacion, marco] = await Promise.all([
    buscarAsignacion(contexto, asignacionId),
    reglasDelMarco(contexto),
  ])
  const leidos = asignacion.documentos
    .filter((d) => d.lectura)
    .map((d) => ({ documentoId: d.id, ficha: FichaTrabajador.parse(d.lectura) }))
  const fichas: Fichas = new Map(
    [marco, ...leidos].map(({ documentoId, ficha }) => [documentoId, ficha]),
  )

  // Vienen del más nuevo al más antiguo: si hay dos contratos, vale el último.
  const contrato = leidos.find((l) => l.ficha.tipo === 'contrato_trabajo')
  const resultado = contrato
    ? aplicarReglasFijas({
        marco,
        contrato,
        anexos: leidos.filter((l) => l.ficha.tipo === 'anexo'),
        faenas: FAENAS,
        papelesExigidos: PAPELES_EXIGIDOS,
        papelesPresentes: asignacion.documentos.flatMap((d) => d.papel ?? []),
      })
    : { hallazgos: [SIN_CONTRATO], pendientes: [] }

  return { resultado, fichas, contrato }
}
