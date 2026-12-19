import { db } from '../lib/db'
import { fechaConAno, nombreDelMes, pesos } from '../lib/reglas'
import type { Evento, ResultadoDeEvento } from '../lib/tipos'
import { anotar } from './bucle'
import { abrirContexto } from './contexto'
import { periodoDe } from './mes'

// Se cierra el ciclo de la plata. El contratista regularizó el mes por el que se le retuvo y el
// agente propone devolver la retención, sin que nadie se lo pida. Lo arma el código: el monto es
// el de la retención y la evidencia son las observaciones de ese mes que quedaron resueltas. La
// devolución la decide el administrador de obra; el agente solo deja la propuesta.

type Regularizada = Extract<Evento, { tipo: 'retencion_regularizada' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export async function proponerLiberacion(evento: Regularizada): Promise<Salida> {
  if (evento.porCuentaDe.rol !== 'mandante') throw new Error('La liberación se propone por cuenta de la constructora.')
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const { marco } = contexto
  const retencion = await db.propuesta.findFirst({
    where: { id: evento.propuestaId, contratoMarcoId: marco.id, tipo: 'retencion' },
    include: { liberacion: { where: { estado: { in: ['pendiente', 'aprobada'] } }, select: { id: true } } },
  })
  if (!retencion) throw new Error('La retención no existe en este contrato marco.')
  // Ya devuelta, o con una devolución por decidir: no hay nada que proponer.
  if (retencion.estado !== 'aprobada' || retencion.liberadaEn || retencion.liberacion.length > 0) {
    await anotar(contexto, 'proponer_liberacion', { retencionId: retencion.id }, { nada: 'ya liberada o con una liberación pendiente' })
    return { estado: 'terminado', vueltas: 0 }
  }
  const monto = retencion.monto ?? 0
  if (monto <= 0) throw new Error('La retención no tiene monto.')

  // Las observaciones del pago de ese mes: ninguna sigue abierta (si no, no habría evento).
  const hallazgos = await db.hallazgo.findMany({
    where: { contratoMarcoId: marco.id, cruce: 'practica_pago' },
    include: { evento: true },
    orderBy: { creadoEn: 'asc' },
  })
  const delMes = hallazgos.filter((h) => periodoDe(h.evento) === evento.periodo)
  // Si algo se reabrió entre que se encoló el evento y ahora, no se propone: queda anotado.
  if (delMes.some((h) => h.estado === 'abierto')) {
    await anotar(contexto, 'proponer_liberacion', { retencionId: retencion.id }, { nada: 'el mes tiene observaciones del pago abiertas' })
    return { estado: 'terminado', vueltas: 0 }
  }

  const mes = nombreDelMes(evento.periodo)
  const contratista = marco.contratista.razonSocial
  const retenidaEl = retencion.decididaEn ? fechaConAno(retencion.decididaEn.toISOString().slice(0, 10)) : null
  const resueltas = delMes.map((h) => `«${h.descripcion.replace(/\.$/, '')}»`)
  const fundamento = [
    `${contratista} regularizó ${mes}.`,
    `Se retuvieron ${pesos(monto)}${retenidaEl ? ` el ${retenidaEl}` : ''} por ese mes.`,
    resueltas.length > 0
      ? `${resueltas.length === 1 ? 'La observación del pago quedó resuelta' : `Las ${resueltas.length} observaciones del pago quedaron resueltas`}: ${resueltas.slice(0, 3).join('; ')}${resueltas.length > 3 ? ` y ${resueltas.length - 3} más` : ''}.`
      : 'Ese mes ya no tiene observaciones del pago abiertas.',
    `Propongo devolver los ${pesos(monto)}. La decisión es suya.`,
  ].join(' ')

  const liberacion = await db.propuesta.create({
    data: {
      tipo: 'liberacion',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      asignacionId: retencion.asignacionId,
      cierreMesId: retencion.cierreMesId,
      monto,
      fundamento,
      liberaId: retencion.id,
      eventoId: evento.id,
    },
  })
  const clave = `liberar:${evento.id}`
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
      asunto: `${contratista} regularizó ${mes}: propongo devolver ${pesos(monto)}`,
      texto: fundamento,
    },
  })
  await anotar(
    contexto,
    'proponer_liberacion',
    { retencionId: retencion.id, periodo: evento.periodo },
    { liberacionId: liberacion.id, monto, resueltas: delMes.map((h) => h.id) },
  )
  return { estado: 'terminado', vueltas: 0 }
}
