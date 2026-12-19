import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import {
  cuandoToca,
  fechaEnChile,
  fechaLarga,
  horaEnChile,
  pasoQueToca,
  sinMontos,
  type PasoDePlazo,
} from '../lib/reglas'
import type { Contexto } from './contexto'
import { periodoDe } from './mes'

// Un pedido es lo que se le pidió al contratista en un evento. Está respondido cuando sus hallazgos
// se resuelven: si llega un papel nuevo que tampoco sirve, ese evento hace otro pedido.

type DeUnPedido = { eventoId?: string; contratoMarcoId?: string }

/** Lo que sigue abierto. Si una persona rechazó el ingreso, ya no hay nada que esperar. */
function buscarPendientes(pedido: DeUnPedido) {
  return db.hallazgo.findMany({
    where: {
      eventoId: { not: null },
      contratoMarcoId: { not: null },
      ...pedido,
      estado: 'abierto',
      OR: [
        { cruce: { not: 'papel_papel' } },
        // De alguien que ya trabaja en la obra se avisa en el momento, sin esperar un plazo.
        { asignacion: { ingreso: 'pendiente' } },
      ],
    },
    include: {
      evento: true,
      asignacion: { include: { trabajador: true } },
      arregloDocumento: true,
    },
    orderBy: { creadoEn: 'asc' },
  })
}

function primerAviso(eventoId: string, contratoMarcoId: string, contratistaId: string) {
  return db.aviso.findFirst({
    where: { eventoId, contratoMarcoId, paraEmpresaId: contratistaId, tipo: 'aviso' },
    orderBy: { creadoEn: 'asc' },
  })
}

/**
 * Los pedidos al contratista que ya cumplieron su plazo sin respuesta, como eventos listos para la
 * cola. El reloj la llama cada minuto: la clave impide dar dos veces el mismo paso.
 */
export async function plazosSinRespuesta(
  ahora = new Date(),
  obraId?: string,
): Promise<{ evento: EventoNuevo; clave: string }[]> {
  const marcos = await db.contratoMarco.findMany({
    where: { obraId, hallazgos: { some: { estado: 'abierto', eventoId: { not: null } } } },
    include: { obra: true },
  })
  const vencidos: { evento: EventoNuevo; clave: string }[] = []
  for (const marco of marcos) {
    // Si el contratista acaba de mandar algo, primero se revisa.
    const enCola = await db.evento.count({
      where: {
        obraId: marco.obraId,
        porCuentaDeRol: 'contratista',
        porCuentaDeEmpresaId: marco.contratistaId,
        estado: { in: ['pendiente', 'en_proceso'] },
      },
    })
    if (enCola > 0) continue

    const pendientes = await buscarPendientes({ contratoMarcoId: marco.id })
    for (const eventoId of new Set(pendientes.map((h) => h.eventoId!))) {
      const suyos = pendientes.filter((h) => h.eventoId === eventoId)
      const aviso = await primerAviso(eventoId, marco.id, marco.contratistaId)
      if (!aviso) continue
      const paso = pasoQueToca(suyos, aviso.creadoEn, periodoDe(suyos[0]!.evento), ahora)
      if (!paso) continue
      const base = `contratista_no_responde:${eventoId}:${marco.id}`
      // Ya escalado, no se vuelve atrás a recordar.
      const claves = paso === 'escalar' ? [`${base}:escalar`] : [`${base}:escalar`, `${base}:recordar`]
      if ((await db.evento.count({ where: { clave: { in: claves } } })) > 0) continue
      vencidos.push({
        clave: `${base}:${paso}`,
        evento: {
          tipo: 'plazo_vencido',
          plazo: 'contratista_no_responde',
          obraId: marco.obraId,
          porCuentaDe: { rol: 'mandante', empresaId: marco.obra.mandanteId },
          contratoMarcoId: marco.id,
          asignacionId: null,
          fecha: fechaEnChile(ahora),
          pedido: { eventoId, paso },
        },
      })
    }
  }
  return vencidos
}

const cuando = (momento: Date) =>
  `${fechaLarga(fechaEnChile(momento))} a las ${horaEnChile(momento)}`

/** Todo lo que se sabe de un pedido sin respuesta, o null si ya se respondió. */
export async function reunirPedido(
  { evento, marco }: Contexto,
  { eventoId, paso }: { eventoId: string; paso: PasoDePlazo },
) {
  const aviso = await primerAviso(eventoId, marco.id, marco.contratistaId)
  if (!aviso) return null
  const abiertos = await buscarPendientes({ eventoId, contratoMarcoId: marco.id })
  const pendientes = abiertos.flatMap((h) => {
    const periodo = periodoDe(h.evento)
    const momento = cuandoToca(paso, h, aviso.creadoEn, periodo)
    return momento ? [{ ...h, seEscalaEn: cuandoToca('escalar', h, aviso.creadoEn, periodo) }] : []
  })
  if (pendientes.length === 0) return null

  const avisos = await db.aviso.findMany({
    where: {
      contratoMarcoId: marco.id,
      paraTrabajadorId: null,
      eventoId: { not: evento.id },
      OR: [
        { eventoId },
        { evento: { clave: { startsWith: `contratista_no_responde:${eventoId}:${marco.id}:` } } },
      ],
    },
    orderBy: { creadoEn: 'asc' },
  })
  const alContratista = avisos.filter((a) => a.paraEmpresaId === marco.contratistaId)
  const alAdministrador = avisos.filter((a) => a.paraEmpresaId === marco.obra.mandanteId)
  return {
    pedidosAlContratista: alContratista.map((a) => ({
      cuando: cuando(a.creadoEn),
      esRecordatorio: a.tipo === 'recordatorio',
      ...(a.leidoEn && { loAbrio: cuando(a.leidoEn) }),
      texto: a.texto,
    })),
    // Lo que se le escribió al administrador no se pone a la vista al redactar para el contratista.
    ...(paso === 'recordar'
      ? { elAdministradorYaSabe: alAdministrador.length > 0 }
      : {
          avisosAlAdministrador: alAdministrador.map((a) => ({
            cuando: cuando(a.creadoEn),
            texto: a.texto,
          })),
        }),
    siguePendiente: pendientes.map((h) => ({
      trabajador: h.asignacion?.trabajador.nombre ?? null,
      queNoCalza: paso === 'recordar' ? sinMontos(h.descripcion) : h.descripcion,
      comoSeArregla: h.arregloResumen,
      borradorListoParaFirmar: h.arregloDocumento?.nombre ?? null,
      ...(h.cruce === 'papel_papel' && { consecuencia: 'No puede entrar a la obra' }),
      seInformaAlAdministrador:
        paso === 'recordar' && h.seEscalaEn ? cuando(h.seEscalaEn) : null,
    })),
  }
}
