import { db } from '../lib/db'
import { sumarDias } from '../lib/reglas'
import type { Evento, ResultadoDeEvento } from '../lib/tipos'
import { anotarPasos, guardarCaso } from './casos'
import { abrirContexto } from './contexto'

type IntentoDeIngreso = Extract<Evento, { tipo: 'intento_de_ingreso' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

// Lo que pasa en la portería, hecho caso. La respuesta al portero y los avisos ya salieron en
// el momento, sin el agente; aquí queda el caso de la persona para seguirlo hasta que entre.
// Todo lo arma el código: no hace falta el modelo para contar que alguien no pudo entrar.

export async function seguirIngresoImpedido(evento: IntentoDeIngreso): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const clave = `ingreso_impedido:${evento.asignacionId}`
  const asignacion = await db.asignacion.findFirst({
    where: { id: evento.asignacionId, contratoMarcoId: contexto.marco.id },
    select: { id: true, trabajador: { select: { nombre: true } } },
  })
  if (!asignacion) throw new Error('La asignación no es de este contrato marco.')
  const nombre = asignacion.trabajador.nombre
  const contratista = contexto.marco.contratista.razonSocial

  if (evento.entro) {
    const caso = await db.caso.findUnique({ where: { clave } })
    if (caso && caso.estado !== 'cerrado') {
      await db.caso.update({ where: { id: caso.id }, data: { estado: 'cerrado', plazo: null, siguientePaso: null } })
      await anotarPasos(contexto, caso.id, [`${nombre} entró a la obra a las ${evento.hora}. Cierro el caso.`])
    }
    return { estado: 'terminado', vueltas: 0 }
  }

  // Si el agente llega tarde y la persona ya entró, no hay caso que abrir.
  const entroDespues = await db.consultaPorteria.count({
    where: { asignacionId: asignacion.id, entro: true, creadaEn: { gt: new Date(evento.creadoEn) } },
  })
  if (entroDespues > 0) return { estado: 'terminado', vueltas: 0 }

  await guardarCaso(contexto, {
    clave,
    tipo: 'ingreso_impedido',
    asignacionId: asignacion.id,
    titulo: `${nombre} no pudo entrar a la obra`,
    quePasa: `Hoy a las ${evento.hora} llegó a la portería de ${contexto.marco.obra.nombre} y no pudo entrar: ${evento.motivo}.`,
    consecuencia: 'Mientras no se resuelva, no puede trabajar en la obra.',
    propuesta: null,
    siNadieResponde: {
      fechaLimite: sumarDias(evento.fecha, 1),
      siguientePaso: `Le recuerdo a ${contratista} lo que falta para que ${nombre} pueda entrar.`,
    },
    textos: {
      administrativo: `${nombre}, de ${contratista}, intentó entrar a las ${evento.hora} y no pudo: ${evento.motivo}. Le avisé a ${contratista}. Cierro el caso cuando entre.`,
      contratista: `${nombre} llegó a la portería a las ${evento.hora} y no pudo entrar: ${evento.motivo}. Resuélvelo para que pueda trabajar.`,
      trabajador: null,
    },
    evidencias: [],
    criterioAplicado: null,
    pasos: [`${nombre} no pudo entrar a las ${evento.hora}: ${evento.motivo}. Avisé a ${contratista} y a la constructora.`],
  })
  return { estado: 'terminado', vueltas: 0 }
}
