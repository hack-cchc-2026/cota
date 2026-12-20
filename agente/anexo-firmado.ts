import { db } from '../lib/db'
import { citaExiste, contieneFrase, fechaEnChile, fechaEscrita, formatearRut } from '../lib/reglas'
import { FichaTrabajador } from '../lib/tipos'
import { anotar } from './bucle'
import { buscarAsignacion, type Contexto } from './contexto'
import { revisarLegajo } from './evaluar'
import { enviarAviso } from './herramientas/avisar'
import { proponerIngreso } from './herramientas/proponer'
import { reglasDelMarco } from './lecturas'

/** Lo que un anexo de traslado puede arreglar o echar a perder; lo demás del contrato no lo toca. */
const LO_QUE_CAMBIA: string[] = ['lugar_es_la_obra', 'fechas_en_plazo', 'mismo_trabajador', 'empleador_es_contratista', 'firmas_presentes', 'edad_minima']

type Persona = { nombre: string; rut: string | null }

/**
 * La ficha de un anexo de traslado que escribió el propio agente. No hace falta un lector: el texto
 * es el suyo. Devuelve null si no encuentra con certeza a la persona, la obra y desde cuándo rige.
 */
export function leerAnexoPropio(nombre: string, texto: string, persona: Persona, obra: string): FichaTrabajador | null {
  const parrafos = texto.split(/\n\s*\n/).map((p) => p.trim())
  const lugar = parrafos.find((p) => /lugar de trabajo/i.test(p) && contieneFrase(p, obra))
  const desde = lugar && /desde el (\d{1,2} de [a-záéíóú]+ de \d{4})/i.exec(lugar)
  const inicio = desde && fechaEscrita(desde[1]!)
  const rut = [...texto.matchAll(/\d{1,2}(?:\.\d{3}){2}-[\dkK]/g)]
    .map(([escrito]) => escrito)
    .find((escrito) => persona.rut !== null && formatearRut(escrito) === formatearRut(persona.rut))
  if (!lugar || !desde || !inicio || !rut || !citaExiste(texto, persona.nombre)) return null
  return {
    tipo: 'anexo',
    titulo: nombre,
    datos: [
      { campo: 'trabajador_nombre', valor: persona.nombre, pagina: 1, texto: persona.nombre },
      { campo: 'trabajador_rut', valor: rut, pagina: 1, texto: rut },
      { campo: 'lugar', valor: obra, pagina: 1, texto: lugar },
      { campo: 'fecha_inicio', valor: inicio, pagina: 1, texto: desde[0] },
    ],
    firmas: [
      { quien: 'empleador', presente: true, pagina: 1 },
      { quien: 'trabajador', presente: true, pagina: 1 },
    ],
    ilegibles: [],
  }
}

/**
 * Llegó firmado por los dos el anexo que escribió el agente y era lo único que faltaba: el código
 * lo comprueba con las reglas fijas y cierra la revisión, sin esperar al modelo. Si queda cualquier
 * otra duda devuelve false y la revisión sigue su camino de siempre.
 */
export async function cerrarConAnexoFirmado(contexto: Contexto, asignacionId: string, documentoIds: string[]): Promise<boolean> {
  if (documentoIds.length !== 1) return false
  const [documentoId] = documentoIds as [string]
  const [asignacion, abiertos, firmas] = await Promise.all([
    buscarAsignacion(contexto, asignacionId),
    db.hallazgo.findMany({ where: { asignacionId, estado: 'abierto' } }),
    db.firmaElectronica.findMany({ where: { documentoId } }),
  ])
  const documento = asignacion.documentos.find((d) => d.id === documentoId)
  const loArregla = abiertos.length > 0 && abiertos.every((h) => h.regla === 'lugar_es_la_obra' && h.arregloDocumentoId === documentoId)
  const firmado = (['empleador', 'trabajador'] as const).every((quien) => firmas.some((f) => f.firmante === quien))
  // El resto de la carpeta ya se revisó y no encontró nada más: si llegó otro papel después, se lee todo.
  const { veredictoEn } = asignacion
  const hayOtroNuevo = asignacion.documentos.some(
    (d) => d.id !== documentoId && d.origen === 'subido' && (!veredictoEn || d.creadoEn > veredictoEn),
  )
  if (hayOtroNuevo) return false
  if (!documento?.texto || documento.tipo !== 'anexo' || !loArregla || !firmado) return false

  const { trabajador } = asignacion
  const { obra, contratista } = contexto.marco
  const ficha = leerAnexoPropio(documento.nombre, documento.texto, trabajador, obra.nombre)
  if (!ficha) return false
  const ahora = new Date()
  const { resultado } = revisarLegajo(
    await reglasDelMarco(contexto),
    asignacion.documentos.map((d) => (d.id === documentoId ? { ...d, lectura: ficha } : d)),
    fechaEnChile(ahora),
  )
  const problemas = [...resultado.hallazgos, ...resultado.pendientes].some(({ regla }) => LO_QUE_CAMBIA.includes(regla))
  const vencidos = resultado.vencimientos.some(({ hasta }) => hasta < fechaEnChile(ahora))
  if (problemas || vencidos) return false

  const razon = `El anexo de traslado a ${obra.nombre} quedó firmado por el trabajador y el contratista. Con eso su contrato cubre esta obra.`
  await db.$transaction([
    db.documento.update({ where: { id: documentoId }, data: { lectura: ficha, leidoEn: ahora } }),
    db.hallazgo.updateMany({ where: { id: { in: abiertos.map((h) => h.id) } }, data: { estado: 'resuelto', resueltoEn: ahora } }),
    db.asignacion.update({ where: { id: asignacionId }, data: { veredicto: 'apto', veredictoRazon: razon, veredictoEn: ahora } }),
  ])
  contexto.dictaminadas.add(asignacionId)
  await anotar(contexto, 'registrar_veredicto', { asignacionId, razon, documentoId }, { veredicto: 'apto', hallazgos: [] })

  const propuesta = { asignacionId, fundamento: `${razon} Falta que usted apruebe su ingreso.` }
  await anotar(contexto, 'proponer_ingreso', propuesta, await proponerIngreso.ejecutar(propuesta, contexto))
  const avisos = [
    { para: 'contratista', texto: `${razon} Queda que la constructora apruebe su ingreso.` },
    { para: 'mandante', texto: `${trabajador.nombre}, de ${contratista.razonSocial}, ya tiene su carpeta en regla. ${razon} Puede aprobar su ingreso cuando quiera.` },
  ] as const
  for (const { para, texto } of avisos) {
    const aviso = { para, asignacionId, asunto: `${trabajador.nombre}: anexo firmado, listo para aprobar`, texto }
    await anotar(contexto, 'enviar_aviso', aviso, await enviarAviso.ejecutar(aviso, contexto))
  }
  return true
}
