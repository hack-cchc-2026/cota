import { aplicarReglasFijas, fechaEnChile, type Papel } from '../lib/reglas'
import { FichaTrabajador, type ReglasDelMarco } from '../lib/tipos'
import type { Documento } from '../prisma/generated/client'
import { FAENAS } from './contenido'
import { buscarAsignacion, ErrorDeHerramienta, type Contexto } from './contexto'
import type { Fichas } from './juicio'
import { marcoLeido, reglasDelMarco } from './lecturas'
import { sonAntecedentes } from './resguardo'

/** Un certificado de antecedentes no se lee ni cambia el veredicto. */
const delLegajo = (documentos: Documento[]) =>
  documentos.filter((d) => !sonAntecedentes(d.nombre))

export async function evaluar(
  contexto: Contexto,
  asignacionId: string,
  /** Para medir con otras reglas que las que rigen hoy. */
  otroMarco?: { documentoId: string; ficha: ReglasDelMarco },
) {
  const [asignacion, marco] = await Promise.all([
    buscarAsignacion(contexto, asignacionId),
    otroMarco ?? reglasDelMarco(contexto),
  ])
  const sinLeer = delLegajo(asignacion.documentos).filter((d) => !d.lectura && !contexto.ilegibles.has(d.id))
  if (sinLeer.length > 0) {
    throw new ErrorDeHerramienta(
      `Lee primero estos documentos del legajo: ${sinLeer.map((d) => d.id).join(', ')}.`,
    )
  }

  const { resultado, leidos, contrato } = revisarLegajo(
    marco,
    asignacion.documentos,
    fechaEnChile(new Date(contexto.evento.creadoEn)),
  )
  const fichas: Fichas = new Map(
    [...(await marcoLeido(contexto.marco.id)), ...leidos].map(({ documentoId, ficha }) => [
      documentoId,
      ficha,
    ]),
  )
  return { resultado, fichas, contrato }
}

/** Aplica las reglas fijas a los documentos ya leídos, que vienen del más nuevo al más antiguo. */
export function revisarLegajo(
  marco: { documentoId: string; ficha: ReglasDelMarco },
  papelesDelLegajo: Documento[],
  hoy: string,
) {
  const documentos = delLegajo(papelesDelLegajo).map((d) => ({
    documentoId: d.id,
    papel: d.tipo === 'papel_legajo' ? `${d.papel ?? ''} ${d.nombre}` : d.papel,
    ficha: d.lectura ? FichaTrabajador.parse(d.lectura) : null,
  }))
  const leidos = documentos.flatMap(({ documentoId, ficha }) =>
    ficha ? [{ documentoId, ficha }] : [],
  )
  // Si hay dos contratos, vale el último.
  const contrato = leidos.find((l) => l.ficha.tipo === 'contrato_trabajo') ?? null
  const anexos = leidos.filter((l) => l.ficha.tipo === 'anexo')
  const papeles = documentos
    .filter((d) => d.ficha?.tipo !== 'contrato_trabajo' && d.ficha?.tipo !== 'anexo')
    .map(({ documentoId, papel, ficha }): Papel => ({
      documentoId,
      nombre: [papel, ficha?.titulo].filter(Boolean).join(' · '),
      firmado: ficha && ficha.firmas.some((f) => f.quien === 'trabajador' && f.presente),
    }))

  const resultado = aplicarReglasFijas({
    marco,
    contrato,
    anexos,
    otros: leidos.filter((l) => l !== contrato && !anexos.includes(l)),
    papeles,
    faenas: FAENAS,
    hoy,
  })
  return { resultado, leidos, contrato }
}
