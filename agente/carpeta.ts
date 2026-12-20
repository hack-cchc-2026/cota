import { db } from '../lib/db'
import { clasificarArchivo, fechaEnChile, resumirCarpeta, type ArchivoOrdenado } from '../lib/reglas'
import {
  ClasificacionDeArchivo,
  Evento,
  type FichaTrabajador,
  type ProcesarEvento,
  type ResultadoDeEvento,
} from '../lib/tipos'
import type { Prisma } from '../prisma/generated/client'
import { anotar } from './bucle'
import { abrirContexto, type Contexto } from './contexto'
import { fichaDeTrabajador } from './lecturas'
import { separarLegajos } from './separar'

// El contratista sube los papeles de toda su gente de una vez, mezclados. El lector dice qué es
// cada archivo y qué RUT trae, con su cita; el código lo pone en el legajo de su dueño; la revisión
// normal da el veredicto de cada uno; el código escribe el resumen. El agente nunca crea
// trabajadores ni aprueba ingresos: el que no está en la lista se propone.

type CarpetaRecibida = Extract<Evento, { tipo: 'carpeta_recibida' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

const LEER_A_LA_VEZ = 6
const REVISAR_A_LA_VEZ = 3

async function deAPoco<T, R>(cosas: T[], aLaVez: number, hacer: (cosa: T) => Promise<R>): Promise<R[]> {
  const salida: R[] = new Array(cosas.length)
  let siguiente = 0
  const trabajar = async () => {
    while (siguiente < cosas.length) {
      const i = siguiente++
      salida[i] = await hacer(cosas[i]!)
    }
  }
  await Promise.all(Array.from({ length: Math.min(aLaVez, cosas.length) }, trabajar))
  return salida
}

export async function ordenarCarpeta(evento: CarpetaRecibida, revisar: ProcesarEvento): Promise<Salida> {
  if (evento.porCuentaDe.rol !== 'contratista') throw new Error('La carpeta la sube el contratista.')
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const carpeta = await db.carpeta.findFirst({
    where: { id: evento.carpetaId, contratoMarcoId: contexto.marco.id },
    include: { documentos: { orderBy: { nombre: 'asc' } } },
  })
  if (!carpeta) throw new Error('La carpeta no existe o no es de este contrato marco.')
  const hoy = fechaEnChile(new Date(evento.creadoEn))

  const asignaciones = await db.asignacion.findMany({
    where: { contratoMarcoId: contexto.marco.id },
    include: { trabajador: true },
  })
  const lista = asignaciones.map((a) => ({ asignacionId: a.id, nombre: a.trabajador.nombre, rut: a.trabajador.rut }))

  // Un PDF con todos los papeles de una persona se separa primero en un documento por papel.
  const documentos = await separarLegajos(carpeta.documentos)

  // Un archivo ya clasificado no se vuelve a clasificar: un reintento no deshace lo que corrigió una persona.
  const archivos = await deAPoco(documentos, LEER_A_LA_VEZ, async (documento): Promise<ArchivoOrdenado> => {
    const guardada = ClasificacionDeArchivo.safeParse(documento.clasificacion).data
    let ficha: FichaTrabajador | null = null
    try {
      ficha = await fichaDeTrabajador(documento)
    } catch (error) {
      const motivo = `No lo pude leer: ${error instanceof Error ? error.message : String(error)}`
      const clasificacion = guardada ?? { tipo: 'otro' as const, papel: null, asignacionId: null, trabajadorNuevo: null, motivo, cita: null }
      await guardar(documento.id, clasificacion, false)
      return { documentoId: documento.id, clasificacion, ficha: null }
    }
    if (guardada) return { documentoId: documento.id, clasificacion: { ...guardada, asignacionId: documento.asignacionId }, ficha }
    const clasificacion = clasificarArchivo(ficha, lista)
    await guardar(documento.id, clasificacion, true)
    return { documentoId: documento.id, clasificacion, ficha }
  })
  await anotar(
    contexto,
    'ordenar_carpeta',
    { carpetaId: carpeta.id, archivos: archivos.length },
    archivos.map(({ documentoId, clasificacion: c }) => ({ documentoId, tipo: c.tipo, papel: c.papel, asignacionId: c.asignacionId, nuevo: c.trabajadorNuevo?.rut ?? null })),
  )

  // Lo que ya se sabe queda a la vista mientras corre la revisión de cada legajo.
  const sinVeredictos = resumirCarpeta({ hoy, archivos, lista, veredictos: new Map() })
  await db.carpeta.update({ where: { id: carpeta.id }, data: { resultado: sinVeredictos as Prisma.InputJsonValue } })

  const porRevisar = [...new Set(archivos.flatMap((a) => (a.clasificacion.asignacionId ? [a.clasificacion.asignacionId] : [])))]
  const revisiones = await deAPoco(porRevisar, REVISAR_A_LA_VEZ, (asignacionId) => revisarLegajo(contexto, carpeta.id, asignacionId, revisar))

  const revisadas = await db.asignacion.findMany({ where: { id: { in: porRevisar } }, select: { id: true, veredicto: true, veredictoRazon: true } })
  const veredictos = new Map(
    revisadas.flatMap((a) => (a.veredicto ? [[a.id, { estado: a.veredicto, razon: a.veredictoRazon }] as const] : [])),
  )
  const resultado = resumirCarpeta({ hoy, archivos, lista, veredictos })
  await db.carpeta.update({
    where: { id: carpeta.id },
    data: { resultado: resultado as Prisma.InputJsonValue, estado: 'ordenada', ordenadaEn: new Date() },
  })
  // En el chat va también una línea por persona, sin montos: ahí lo lee además la constructora.
  const porPersona = resultado.trabajadores.map((t) => `${t.nombre}: ${t.resumen.replace(/\$\s?\d[\d.]*/g, '[monto]')}`)
  await avisar(contexto, carpeta.id, [resultado.resumen, ...porPersona].join('\n\n'))
  return {
    estado: revisiones.every((r) => r.estado === 'terminado') ? 'terminado' : 'tope_de_vueltas',
    vueltas: revisiones.reduce((total, r) => total + r.vueltas, 0),
  }
}

/** Si es de alguien de la lista, el archivo pasa a su legajo: es reversible, la persona lo puede mover. */
async function guardar(documentoId: string, clasificacion: ClasificacionDeArchivo, asignar: boolean) {
  await db.documento.update({
    where: { id: documentoId },
    data: {
      clasificacion: clasificacion as Prisma.InputJsonValue,
      ...(asignar && clasificacion.asignacionId
        ? { asignacionId: clasificacion.asignacionId, tipo: clasificacion.tipo, papel: clasificacion.papel }
        : {}),
    },
  })
}

/**
 * La revisión normal de un legajo, como si los papeles hubieran llegado uno por uno: un evento
 * `documentos_recibidos` propio, con su bitácora. La clave impide revisarlo dos veces.
 */
async function revisarLegajo(contexto: Contexto, carpetaId: string, asignacionId: string, revisar: ProcesarEvento) {
  const { marco, evento } = contexto
  const clave = `carpeta:${carpetaId}:${asignacionId}`
  const anterior = await db.evento.findUnique({ where: { clave } })
  if (anterior?.estado === 'terminado') return { estado: 'terminado' as const, vueltas: 0 }
  const documentos = await db.documento.findMany({ where: { asignacionId, origen: 'subido' }, select: { id: true } })
  const fila =
    anterior ??
    (await db.evento.create({
      data: {
        clave,
        tipo: 'documentos_recibidos',
        // Lo corre este mismo evento: el proceso de fondo no lo toma.
        estado: 'en_proceso',
        tomadoEn: new Date(),
        obraId: marco.obraId,
        porCuentaDeRol: evento.porCuentaDe.rol,
        porCuentaDeEmpresaId: evento.porCuentaDe.empresaId,
        datos: { contratoMarcoId: marco.id, documentos: documentos.map((d) => ({ documentoId: d.id, asignacionId })) },
      },
    }))
  const resultado = await revisar(
    Evento.parse({
      ...(fila.datos as object),
      id: fila.id,
      tipo: fila.tipo,
      obraId: fila.obraId,
      porCuentaDe: evento.porCuentaDe,
      creadoEn: fila.creadoEn.toISOString(),
    }),
  )
  await db.evento.update({
    where: { id: fila.id },
    data: {
      estado: resultado.estado === 'fallido' ? 'fallido' : 'terminado',
      error: resultado.error,
      vueltas: resultado.vueltas,
      terminadoEn: new Date(),
    },
  })
  return resultado
}

async function avisar({ evento, marco }: Contexto, carpetaId: string, resumen: string) {
  const clave = `carpeta:${carpetaId}`
  await db.aviso.upsert({
    where: { clave },
    update: { texto: resumen },
    create: {
      clave,
      tipo: 'aviso',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      eventoId: evento.id,
      paraEmpresaId: marco.contratistaId,
      asunto: 'Ordené su carpeta',
      texto: resumen,
    },
  })
}
