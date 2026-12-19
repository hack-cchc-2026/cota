import { db } from '../lib/db'
import { MOTIVO } from '../lib/porteria/decidir'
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

  // Con el ingreso suspendido, el caso es el de la suspensión: el intento se anota ahí.
  if (evento.motivo === MOTIVO.ingreso_suspendido) {
    const suspension = await db.caso.findFirst({
      where: { asignacionId: asignacion.id, tipo: 'suspension_de_ingreso', estado: { not: 'cerrado' } },
      select: { id: true },
    })
    if (suspension) await anotarPasos(contexto, suspension.id, [`${nombre} intentó entrar a las ${evento.hora} y la portería no lo dejó pasar: su ingreso está suspendido.`])
    return { estado: 'terminado', vueltas: 0 }
  }

  // Si lo que falta es aprobar el ingreso, el que se tiene que mover es la constructora; si
  // falta un papel, el contratista.
  const toca = evento.motivo === MOTIVO.falta_aprobar_ingreso ? 'constructora' : 'contratista'
  const paso = `${nombre} no pudo entrar a las ${evento.hora}: ${evento.motivo}. Avisé a ${contratista} y a la constructora.`

  // Si el agente llega tarde y la persona ya entró, no hay caso que abrir.
  const entroDespues = await db.consultaPorteria.count({
    where: { asignacionId: asignacion.id, entro: true, creadaEn: { gt: new Date(evento.creadoEn) } },
  })
  if (entroDespues > 0) return { estado: 'terminado', vueltas: 0 }

  // Si ya hay un caso de metas abierto por esta persona, es el mismo problema: se le suma el paso.
  const deMetas = await db.caso.findFirst({
    where: { asignacionId: asignacion.id, tipo: { in: ['meta_pendiente', 'meta_en_riesgo'] }, estado: { not: 'cerrado' } },
    select: { id: true },
  })
  if (deMetas) {
    await anotarPasos(contexto, deMetas.id, [paso])
    return { estado: 'terminado', vueltas: 0 }
  }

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
      siguientePaso:
        toca === 'constructora'
          ? `Recordatorio al administrativo de obra para que apruebe el ingreso de ${nombre}; si sigue sin respuesta, aviso al administrador de obra.`
          : `Recordatorio a ${contratista} para que resuelva lo que le falta a ${nombre}; si sigue sin respuesta, aviso al administrador de obra.`,
    },
    textos: {
      administrativo:
        toca === 'constructora'
          ? `${nombre}, de ${contratista}, intentó entrar a las ${evento.hora} y no pudo: ${evento.motivo}. Sus papeles están en regla; apruébalo en la bandeja para que pueda entrar. Cierro el caso cuando entre.`
          : `${nombre}, de ${contratista}, intentó entrar a las ${evento.hora} y no pudo: ${evento.motivo}. Le avisé a ${contratista}. Cierro el caso cuando entre.`,
      contratista:
        toca === 'constructora'
          ? `${nombre} llegó a la portería a las ${evento.hora} y no pudo entrar: ${evento.motivo}. No te toca hacer nada; ya se lo pedí a la constructora.`
          : `${nombre} llegó a la portería a las ${evento.hora} y no pudo entrar: ${evento.motivo}. Resuélvelo para que pueda trabajar.`,
      trabajador: null,
    },
    evidencias: [],
    criterioAplicado: null,
    pasos: [paso],
  })
  return { estado: 'terminado', vueltas: 0 }
}
