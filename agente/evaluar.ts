import { aplicarReglasFijas, fechaEnChile, type Papel } from '../lib/reglas'
import { FichaTrabajador } from '../lib/tipos'
import { FAENAS } from './contenido'
import { buscarAsignacion, ErrorDeHerramienta, type Contexto } from './contexto'
import type { Fichas } from './juicio'
import { reglasDelMarco } from './lecturas'
import { sonAntecedentes } from './resguardo'

export async function evaluar(contexto: Contexto, asignacionId: string) {
  const [asignacion, marco] = await Promise.all([
    buscarAsignacion(contexto, asignacionId),
    reglasDelMarco(contexto),
  ])
  // Un certificado de antecedentes no se lee ni cambia el veredicto.
  const delLegajo = asignacion.documentos.filter((d) => !sonAntecedentes(d.nombre))
  const sinLeer = delLegajo.filter((d) => !d.lectura && !contexto.ilegibles.has(d.id))
  if (sinLeer.length > 0) {
    throw new ErrorDeHerramienta(
      `Lee primero estos documentos del legajo: ${sinLeer.map((d) => d.id).join(', ')}.`,
    )
  }

  // Vienen del más nuevo al más antiguo: si hay dos contratos, vale el último.
  const documentos = delLegajo.map((d) => ({
    documentoId: d.id,
    papel: d.tipo === 'papel_legajo' ? `${d.papel ?? ''} ${d.nombre}` : d.papel,
    ficha: d.lectura ? FichaTrabajador.parse(d.lectura) : null,
  }))
  const leidos = documentos.flatMap(({ documentoId, ficha }) =>
    ficha ? [{ documentoId, ficha }] : [],
  )
  const fichas: Fichas = new Map(
    [marco, ...leidos].map(({ documentoId, ficha }) => [documentoId, ficha]),
  )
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
    hoy: fechaEnChile(),
  })
  return { resultado, fichas, contrato }
}
