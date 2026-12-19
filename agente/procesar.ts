import { db } from '../lib/db'
import { fechaEnChile, fechaLarga } from '../lib/reglas'
import { Evento, type ProcesarEvento, type ResultadoDeEvento } from '../lib/tipos'
import type { Evento as FilaDeEvento } from '../prisma/generated/client'
import { anotar, correrBucle } from './bucle'
import { abrirContexto, alcanceDe } from './contexto'
import { comoFecha, cruzarYGuardar, registrarMarcas, repartoDelDia } from './dia'
import { HERRAMIENTAS, HERRAMIENTAS_DEL_DIA } from './herramientas'
import { fichaDeAsistencia, reglasDelMarco } from './lecturas'
import { sistema } from './sistema'

type EventoDe<T extends Evento['tipo']> = Extract<Evento, { tipo: T }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export const procesarEvento: ProcesarEvento = async (evento) => {
  try {
    return { eventoId: evento.id, ...(await atender(evento)), error: null }
  } catch (error) {
    console.error(`Falló el evento ${evento.id}:`, error)
    const mensaje = error instanceof Error ? error.message : String(error)
    return { eventoId: evento.id, estado: 'fallido', vueltas: 0, error: mensaje }
  }
}

/** Arma el evento a partir de su fila en la cola. */
export function eventoDesdeFila(fila: FilaDeEvento): Evento {
  return Evento.parse({
    ...(fila.datos as object),
    id: fila.id,
    tipo: fila.tipo,
    obraId: fila.obraId,
    porCuentaDe: { rol: fila.porCuentaDeRol, empresaId: fila.porCuentaDeEmpresaId },
    creadoEn: fila.creadoEn.toISOString(),
  })
}

async function atender(evento: Evento): Promise<Salida> {
  switch (evento.tipo) {
    case 'contrato_marco_recibido':
      return leerMarco(evento)
    case 'documentos_recibidos':
      return revisarDocumentos(evento)
    case 'asistencia_recibida':
      return revisarAsistencia(evento)
    case 'ficha_diaria_recibida':
      return revisarFicha(evento)
    default:
      throw new Error(`El agente todavía no atiende eventos de tipo ${evento.tipo}.`)
  }
}

// Extraer las reglas no necesita decisiones: basta el lector, sin pasar por el bucle.
async function leerMarco(evento: EventoDe<'contrato_marco_recibido'>): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const { documentoId, ficha } = await reglasDelMarco(contexto, evento.documentoId)
  await anotar(contexto, 'leer_contrato_marco', { documentoId }, ficha)
  return { estado: 'terminado', vueltas: 0 }
}

async function revisarDocumentos(evento: EventoDe<'documentos_recibidos'>): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const ids = [...new Set(evento.documentos.map((d) => d.asignacionId))]
  const asignaciones = await db.asignacion.findMany({
    where: { id: { in: ids }, contratoMarcoId: contexto.marco.id },
    include: { trabajador: true },
  })
  if (asignaciones.length !== ids.length) {
    throw new Error('El evento trae trabajadores que no son de este contrato marco.')
  }

  const pedido = JSON.stringify({
    evento: 'Llegaron documentos de trabajadores',
    hoy: fechaEnChile(),
    obra: contexto.marco.obra.nombre,
    contratista: contexto.marco.contratista.razonSocial,
    trabajadores: asignaciones.map(({ id, trabajador }) => ({
      asignacionId: id,
      nombre: trabajador.nombre,
      documentosNuevos: evento.documentos
        .filter((d) => d.asignacionId === id)
        .map((d) => d.documentoId),
    })),
  })

  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS,
    sistema: sistema(),
    pedido,
    loQueFalta: () => {
      const faltan = ids.filter((id) => !contexto.dictaminadas.has(id))
      return faltan.length > 0 ? `Falta registrar el veredicto de: ${faltan.join(', ')}.` : null
    },
  })
}

// La hoja es de toda la obra: se reparte entre los contratos marco y cada cruce corre aparte, para
// que a un contratista nunca le llegue gente de otro.
async function revisarAsistencia(evento: EventoDe<'asistencia_recibida'>): Promise<Salida> {
  const { obraId, fecha, porCuentaDe } = evento
  const documento = await db.documento.findFirst({
    where: { AND: [{ id: evento.documentoId, tipo: 'asistencia', obraId }, alcanceDe(evento).documentos] },
    include: { obra: true },
  })
  if (!documento || porCuentaDe.rol !== 'mandante') {
    throw new Error('La asistencia no existe o no es de una obra de esta constructora.')
  }
  const ficha = await fichaDeAsistencia(documento)
  if (ficha.fecha && ficha.fecha !== fecha) {
    throw new Error(`La hoja es del ${ficha.fecha} y se subió como la del ${fecha}.`)
  }
  await db.documento.update({ where: { id: documento.id }, data: { fecha: comoFecha(fecha) } })
  await registrarMarcas(obraId, fecha, { documentoId: documento.id, ficha })

  const { marcoIds, sinContratista } = await repartoDelDia(obraId, fecha)
  if (sinContratista.length > 0) {
    const clave = `${evento.id}:sin-contratista`
    const personas = sinContratista.map(
      (r) => `- ${r.nombre}, RUT ${r.rut}${r.horaEntrada ? `, entrada a las ${r.horaEntrada}` : ''}`,
    )
    await db.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        clave,
        tipo: 'escalamiento',
        obraId,
        eventoId: evento.id,
        paraEmpresaId: documento.obra.mandanteId,
        asunto: 'Marcaron asistencia sin estar registrados',
        texto: `El ${fechaLarga(fecha)} estas personas marcaron entrada en ${documento.obra.nombre} y no están registradas con ningún contratista:\n${personas.join('\n')}\n\nLa hoja no permite saber con quién vienen. Usted decide si siguen en la obra mientras se aclara.`,
      },
    })
  }
  const salidas = await Promise.all(marcoIds.map((id) => cruzarMarco(evento, id)))
  return {
    estado: salidas.some((s) => s.estado !== 'terminado') ? 'tope_de_vueltas' : 'terminado',
    vueltas: salidas.reduce((total, s) => total + s.vueltas, 0),
  }
}

async function revisarFicha(evento: EventoDe<'ficha_diaria_recibida'>): Promise<Salida> {
  const ficha = await db.fichaDiaria.findFirst({
    where: {
      AND: [
        {
          id: evento.fichaDiariaId,
          contratoMarcoId: evento.contratoMarcoId,
          fecha: comoFecha(evento.fecha),
          cerradaEn: { not: null },
        },
        alcanceDe(evento).fichasDiarias,
      ],
    },
  })
  if (!ficha) throw new Error('La ficha del día no existe o todavía no está cerrada.')
  return cruzarMarco(evento, evento.contratoMarcoId)
}

async function cruzarMarco(
  evento: EventoDe<'asistencia_recibida' | 'ficha_diaria_recibida'>,
  contratoMarcoId: string,
): Promise<Salida> {
  const contexto = await abrirContexto(evento, contratoMarcoId)
  const { hayFicha, nuevos, pendientes } = await cruzarYGuardar(contexto, evento.fecha)
  await anotar(contexto, 'cruzar_dia', { fecha: evento.fecha }, { nuevos, pendientes })
  // Un día cuadrado no molesta a nadie: ni siquiera hace falta el modelo.
  if (nuevos.length === 0 && pendientes.length === 0) return { estado: 'terminado', vueltas: 0 }

  const pedido = JSON.stringify({
    evento: 'Se cruzó la asistencia del día',
    fecha: evento.fecha,
    hoy: fechaEnChile(),
    obra: contexto.marco.obra.nombre,
    contratista: contexto.marco.contratista.razonSocial,
    fichaDelContratista: hayFicha ? 'ya llegó' : 'todavía no llega',
    hallazgos: nuevos.map(({ regla, registroDiaId, descripcion, arreglo }) => ({
      regla,
      registroDiaId,
      descripcion,
      arreglo: arreglo?.resumen ?? null,
    })),
    pendientes,
    avisarA: [...contexto.porAvisar],
  })
  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS_DEL_DIA,
    sistema: sistema(),
    pedido,
    loQueFalta: () => {
      const faltan = [...contexto.porAvisar].filter((quien) => !contexto.avisados.has(quien))
      if (contexto.pendientesDelDia.size > 0) {
        return `Falta juzgar: ${[...contexto.pendientesDelDia.keys()].join(', ')}.`
      }
      return faltan.length > 0 ? `Falta avisar a: ${faltan.join(', ')}.` : null
    },
  })
}
