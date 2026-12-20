import { db } from '../lib/db'
import {
  fechaEnChile,
  fechaLarga,
  horaEnChile,
  limiteDelMes,
  mesAnterior,
  nombreDelMes,
} from '../lib/reglas'
import {
  Evento,
  FichaContratoMarco,
  type ProcesarEvento,
  type ResultadoDeEvento,
} from '../lib/tipos'
import type { Evento as FilaDeEvento, Prisma } from '../prisma/generated/client'
import { anotar, correrBucle } from './bucle'
import { abrirContexto, alcanceDe, buscarAsignacion, type Contexto } from './contexto'
import { comoFecha, cruzarYGuardar, registrarMarcas, repartoDelDia } from './dia'
import {
  HERRAMIENTAS,
  HERRAMIENTAS_DEL_DIA,
  HERRAMIENTAS_DEL_MES,
  HERRAMIENTAS_DEL_PLAZO,
} from './herramientas'
import { fichaDeAsistencia } from './lecturas'
import { cerrarConAnexoFirmado } from './anexo-firmado'
import { afectados, recibirMarco } from './marco'
import { cerrarMes, explicarCalculo, pedidosAnteriores, recibirPapeles } from './mes'
import { atenderAusencia } from './ausencias'
import { ordenarCarpeta } from './carpeta'
import { conversarEnElChat } from './chat'
import { proponerSuspensiones } from './suspension'
import { proponerLiberacion } from './liberar'
import { mediar } from './mediar'
import { responderConsulta } from './consulta'
import { revisarPedidoDeDesvinculacion } from './desvinculacion'
import { perseguirMeta } from './meta'
import { responderMensaje } from './mensaje'
import { parteDeLaManana } from './parte'
import { seguirIngresoImpedido } from './porteria'
import { resumenSemanal } from './semana'
import { reunirPedido } from './plazos'
import { avisarCalendario, insistirUrgente, recordarPapelesDelMes, resumirElDia } from './iniciativas'
import { avisarIngresoDetenido, avisarPorAprobar, redactarContrato } from './ingreso'
import { avisarVencimientos, pedirAsistencia, pedirFicha } from './reloj'
import { faltoElModelo, medirConsumo, type Consumo } from './modelo'
import { terminarCierreSinModelo } from './cierre-sin-modelo'
import { sistema } from './sistema'

type EventoDe<T extends Evento['tipo']> = Extract<Evento, { tipo: T }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export const procesarEvento: ProcesarEvento = async (evento) => {
  const { resultado, consumo } = medirConsumo(() => atender(evento))
  try {
    return { eventoId: evento.id, ...(await resultado), error: null }
  } catch (error) {
    console.error(`Falló el evento ${evento.id}:`, error)
    const mensaje = error instanceof Error ? error.message : String(error)
    return { eventoId: evento.id, estado: 'fallido', vueltas: 0, error: mensaje }
  } finally {
    await guardarConsumo(evento.id, consumo())
  }
}

/**
 * Los tokens que gastó el evento quedan en sus datos, por modelo. Al volver a leer el evento el
 * esquema descarta la clave, así que un reintento no la arrastra.
 */
async function guardarConsumo(eventoId: string, consumo: Consumo[]) {
  if (consumo.length === 0) return
  try {
    const fila = await db.evento.findUnique({ where: { id: eventoId }, select: { datos: true } })
    if (!fila) return
    const datos = { ...(fila.datos as Prisma.JsonObject), consumo } as Prisma.InputJsonValue
    await db.evento.update({ where: { id: eventoId }, data: { datos } })
  } catch (error) {
    console.error(`No se pudo guardar el consumo del evento ${eventoId}:`, error)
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
    case 'cierre_de_mes_recibido': {
      const contexto = await abrirContexto(evento, evento.contratoMarcoId)
      await recibirPapeles(contexto, evento.documentos, evento.periodo)
      return revisarMes(contexto, evento.periodo)
    }
    case 'plazo_vencido': {
      const { plazo, contratoMarcoId, asignacionId, pedido, paso, avisoId, documentoId } = evento
      if (plazo === 'cierre_del_dia') {
        await resumirElDia(evento)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (plazo === 'calendario') {
        await avisarCalendario(evento)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (plazo === 'urgente_sin_leer' && avisoId) {
        await insistirUrgente(evento, avisoId)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (plazo === 'ingreso_por_aprobar') {
        await avisarPorAprobar(evento)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && asignacionId && plazo === 'contrato_por_redactar') {
        await redactarContrato(await abrirContexto(evento, contratoMarcoId), asignacionId)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && asignacionId && plazo === 'ingreso_detenido') {
        await avisarIngresoDetenido(await abrirContexto(evento, contratoMarcoId), asignacionId)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && documentoId && plazo.startsWith('ausencia_')) {
        await atenderAusencia(await abrirContexto(evento, contratoMarcoId), documentoId)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && plazo === 'papeles_del_mes') {
        await recordarPapelesDelMes(await abrirContexto(evento, contratoMarcoId), evento)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (plazo === 'sin_asistencia' && paso) {
        await pedirAsistencia(evento, paso)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && plazo === 'sin_ficha' && paso) {
        await pedirFicha(await abrirContexto(evento, contratoMarcoId), evento, paso)
        return { estado: 'terminado', vueltas: 0 }
      }
      if (contratoMarcoId && asignacionId && plazo === 'papel_por_vencer') {
        return revisarVencimiento(await abrirContexto(evento, contratoMarcoId), evento, asignacionId)
      }
      if (contratoMarcoId && plazo === 'cierre_de_mes') {
        const contexto = await abrirContexto(evento, contratoMarcoId)
        return revisarMes(contexto, mesAnterior(evento.fecha))
      }
      if (contratoMarcoId && plazo === 'contratista_no_responde' && pedido) {
        return insistir(await abrirContexto(evento, contratoMarcoId), pedido)
      }
      throw new Error(`El agente todavía no atiende el plazo ${plazo} de este evento.`)
    }
    case 'parte_de_la_manana':
      return parteDeLaManana(evento)
    case 'resumen_semanal':
      return resumenSemanal(evento)
    case 'carpeta_recibida':
      return ordenarCarpeta(evento, procesarEvento)
    case 'revision_de_desvinculacion':
      return revisarPedidoDeDesvinculacion(evento)
    case 'consulta':
      return responderConsulta(evento)
    case 'retencion_regularizada':
      return proponerLiberacion(evento)
    case 'mediacion':
      return mediar(evento)
    case 'revision_de_meta':
      return perseguirMeta(evento)
    case 'mensaje_al_agente':
      return responderMensaje(evento)
    case 'intento_de_ingreso':
      return seguirIngresoImpedido(evento)
    case 'mensaje_del_chat':
      return conversarEnElChat(evento)
  }
}

async function leerMarco(evento: EventoDe<'contrato_marco_recibido'>): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const { documentoId } = evento
  const lectura = await recibirMarco(contexto, documentoId)
  const revisar = lectura ? await afectados(contexto, lectura) : []
  const ids = revisar.map((a) => a.id)
  const cambios = lectura?.cambios ?? []
  await anotar(contexto, 'leer_contrato_marco', { documentoId }, { cambios, afectados: ids })
  if (ids.length === 0) return { estado: 'terminado', vueltas: 0 }

  return dictaminar(contexto, ids, {
    evento: 'Cambió el contrato marco',
    cambios: cambios.map(({ nombre, antes, ahora }) => ({ dato: nombre, antes, ahora })),
    trabajadores: revisar.map(({ id, trabajador, veredicto, veredictoRazon, ingreso }) => ({
      asignacionId: id,
      nombre: trabajador.nombre,
      veredictoAnterior: veredicto,
      razonAnterior: veredictoRazon,
      ingreso,
    })),
  })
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
  if (ids.length === 1 && (await cerrarConAnexoFirmado(contexto, ids[0]!, evento.documentos.map((d) => d.documentoId)))) {
    return { estado: 'terminado', vueltas: 0 }
  }

  return dictaminar(contexto, ids, {
    evento: 'Llegaron documentos de trabajadores',
    trabajadores: asignaciones.map(({ id, trabajador }) => ({
      asignacionId: id,
      nombre: trabajador.nombre,
      documentosNuevos: evento.documentos
        .filter((d) => d.asignacionId === id)
        .map((d) => d.documentoId),
    })),
  })
}

async function revisarVencimiento(
  contexto: Contexto,
  evento: EventoDe<'plazo_vencido'>,
  asignacionId: string,
): Promise<Salida> {
  const vencidos = await avisarVencimientos(contexto, evento, asignacionId)
  await anotar(contexto, 'revisar_vencimientos', { asignacionId }, { vencidos })
  if (vencidos.length === 0) return { estado: 'terminado', vueltas: 0 }

  const { trabajador, veredicto } = await buscarAsignacion(contexto, asignacionId)
  contexto.porAvisar.add('contratista')
  return dictaminar(contexto, [asignacionId], {
    evento: 'Venció un papel de un trabajador que ya está en la obra',
    trabajadores: [
      { asignacionId, nombre: trabajador.nombre, veredictoAnterior: veredicto, vencidos },
    ],
  })
}

/** Deja un veredicto por trabajador, con sus arreglos y avisos. */
function dictaminar(contexto: Contexto, ids: string[], pedido: object): Promise<Salida> {
  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS,
    sistema: sistema(),
    pedido: JSON.stringify({
      hoy: fechaEnChile(new Date(contexto.evento.creadoEn)),
      obra: contexto.marco.obra.nombre,
      contratista: contexto.marco.contratista.razonSocial,
      ...pedido,
    }),
    loQueFalta: () => {
      const faltan = ids.filter((id) => !contexto.dictaminadas.has(id))
      if (faltan.length > 0) return `Falta registrar el veredicto de: ${faltan.join(', ')}.`
      const sinAvisar = [...contexto.porAvisar].filter((quien) => !contexto.avisados.has(quien))
      if (sinAvisar.includes('mandante')) {
        return 'Falta avisar hoy al administrador de obra, con escalar, de quienes lo pide la nota de su veredicto.'
      }
      return sinAvisar.length > 0 ? 'Falta avisar al contratista con enviar_aviso.' : null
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
  if (ficha.filas.length === 0) {
    throw new Error('El archivo no trae a ninguna persona: no parece una hoja de asistencia.')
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
  // Quien trabajó sin estar habilitado: el código abre el caso y propone suspender su ingreso.
  await proponerSuspensiones(contexto, evento.fecha, nuevos)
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

async function revisarMes(contexto: Contexto, periodo: string): Promise<Salida> {
  const { evento, marco } = contexto
  // Manda el día en que llegó el evento: si se atiende tarde, el contratista no pierde su plazo.
  const hoy = fechaEnChile(new Date(evento.creadoEn))
  const mes = nombreDelMes(periodo)
  const { cierres, hallazgos, vencido, pendiente } = await cerrarMes(contexto, periodo, hoy)
  await anotar(contexto, 'cruzar_mes', { periodo }, { cierres, hallazgos, retencion: contexto.retencion })

  if (hallazgos.length === 0) {
    // Al vencer el plazo no se repite lo que ya se dijo cuando llegaron los papeles.
    if (evento.tipo !== 'plazo_vencido') await avisarMesCuadrado(contexto, mes, cierres.length, pendiente)
    return { estado: 'terminado', vueltas: 0 }
  }
  if (contexto.porAvisar.size === 0) return { estado: 'terminado', vueltas: 0 }

  // Al vencer el plazo los papeles ya están leídos y el cruce es aritmética: no queda nada que juzgar.
  if (evento.tipo === 'plazo_vencido') {
    await terminarCierreSinModelo(contexto, { mes, plazo: limiteDelMes(periodo), vencido, hallazgos })
    return { estado: 'terminado', vueltas: 0 }
  }

  const { retencion } = contexto
  let salida: Salida
  try {
    salida = await correrBucle({
    contexto,
    herramientas: HERRAMIENTAS_DEL_MES,
    sistema: sistema(),
    pedido: JSON.stringify({
      evento: 'Llegaron papeles del cierre de mes',
      mes,
      hoy,
      plazoDelContratista: limiteDelMes(periodo),
      plazoVencido: vencido,
      pedidosAnterioresAlContratista: await pedidosAnteriores(contexto, periodo),
      obra: marco.obra.nombre,
      contratista: marco.contratista.razonSocial,
      hallazgos: hallazgos.map(({ regla, descripcion, arreglo }) => ({
        regla,
        descripcion,
        arreglo: arreglo?.resumen ?? null,
      })),
      retencionPorProponer: retencion && {
        monto: retencion.monto,
        calculo: explicarCalculo(retencion),
        loQueDiceElContrato: FichaContratoMarco.safeParse(marco.reglas)
          .data?.datos
          .filter((d) => d.campo === 'retenciones')
          .map((d) => d.texto),
      },
      avisarA: [...contexto.porAvisar],
    }),
    loQueFalta: () => {
      if (retencion && !contexto.retencionPropuesta) return 'Falta proponer la retención.'
      const faltan = [...contexto.porAvisar].filter((quien) => !contexto.avisados.has(quien))
      return faltan.length > 0 ? `Falta avisar a: ${faltan.join(', ')}.` : null
    },
  })
  } catch (error) {
    if (!faltoElModelo(error)) throw error
    console.error(`El modelo no respondió en el cierre de ${mes}; lo termina el código:`, error)
    salida = { estado: 'terminado', vueltas: 0 }
  }
  // Retener y avisar no dependen de que el modelo responda.
  await terminarCierreSinModelo(contexto, { mes, plazo: limiteDelMes(periodo), vencido, hallazgos })
  return salida.estado === 'tope_de_vueltas' ? { ...salida, estado: 'terminado' } : salida
}

async function insistir(
  contexto: Contexto,
  pedido: NonNullable<EventoDe<'plazo_vencido'>['pedido']>,
): Promise<Salida> {
  const { evento, marco } = contexto
  const { paso } = pedido
  const resumen = await reunirPedido(contexto, pedido)
  await anotar(contexto, 'revisar_pedido', pedido, resumen)
  // Se respondió mientras tanto: no se recuerda algo ya resuelto.
  if (!resumen) return { estado: 'terminado', vueltas: 0 }

  const destinatario = paso === 'recordar' ? 'contratista' : 'mandante'
  const ahora = new Date(evento.creadoEn)
  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS_DEL_PLAZO[paso],
    sistema: sistema(),
    pedido: JSON.stringify({
      evento: 'El contratista no ha respondido un pedido',
      ahora: `${fechaLarga(fechaEnChile(ahora))}, ${horaEnChile(ahora)}`,
      toca: paso === 'recordar' ? 'recordarle al contratista' : 'avisar al administrador de obra',
      obra: marco.obra.nombre,
      contratista: marco.contratista.razonSocial,
      ...resumen,
    }),
    loQueFalta: () => (contexto.avisados.has(destinatario) ? null : 'Falta enviar el mensaje.'),
  })
}

async function avisarMesCuadrado(
  { evento, marco }: Contexto,
  mes: string,
  personas: number,
  hayRetencionPendiente: boolean,
) {
  const clave = `${evento.id}:mes-cuadrado`
  const gente = personas === 1 ? 'La persona que marcó' : `Las ${personas} personas que marcaron`
  const detalle =
    personas === 0
      ? 'Nadie marcó asistencia ese mes: las personas que aparecen en la planilla tenían una ausencia justificada.'
      : `${gente} asistencia ${personas === 1 ? 'aparece' : 'aparecen'} con sus días cotizados.`
  const texto = `${marco.contratista.razonSocial} entregó el F30-1 y las planillas de ${mes} de ${marco.obra.nombre}. ${detalle}`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      clave,
      tipo: 'aviso',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      eventoId: evento.id,
      paraEmpresaId: marco.obra.mandanteId,
      asunto: `El cierre de ${mes} cuadra`,
      texto: hayRetencionPendiente
        ? `${texto}\n\nHay una propuesta de retención de ese mes sin decidir. La diferencia que la motivó ya no aparece en los papeles nuevos.`
        : texto,
    },
  })
}
