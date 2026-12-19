import { avisarAcuerdoConfirmado, seguirAcuerdos } from '../agente/acuerdos'
import { cambiosAcordados } from '../agente/calendario'
import { correccionesDeLaObra } from '../agente/herramientas/consultar'
import { abrirContexto } from '../agente/contexto'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { fechaEnChile, REGLA_DE_LA_EMPRESA, sumarDias } from '../lib/reglas'
import { PropuestaDelCaso } from '../lib/tipos'
import { borrarObra, montarObra, subirContratoMarco, type Obra } from './obra'
import { cargarPintores } from './parte'

// La constructora le escribe al agente: un acuerdo con el contratista, una regla de la empresa y
// una que no debería guardar. El agente dictamina con lo legal por confirmar y actúa.

type Nota = (linea: string, bien?: boolean) => void

async function escribir(obra: Obra, usuarioId: string, texto: string) {
  const fila = await db.evento.create({
    data: {
      estado: 'en_proceso',
      tipo: 'mensaje_al_agente',
      obraId: obra.id,
      porCuentaDeRol: 'mandante',
      porCuentaDeEmpresaId: obra.mandante.id,
      datos: { mensaje: { usuarioId, texto } },
    },
  })
  const resultado = await procesarEvento(eventoDesdeFila(fila))
  if (resultado.estado !== 'terminado') throw new Error(resultado.error ?? resultado.estado)
  await db.evento.update({ where: { id: fila.id }, data: { estado: 'terminado' } })
  const respuesta = await db.aviso.findUnique({ where: { clave: `mensaje:${fila.id}` } })
  return { eventoId: fila.id, texto: respuesta?.texto ?? '', paraEmpresaId: respuesta?.paraEmpresaId }
}

// Solo la parte del parte que sigue los acuerdos, sin el modelo.
async function parte(obra: Obra, fecha: string) {
  const fila = await db.evento.create({
    data: {
      estado: 'terminado',
      tipo: 'parte_de_la_manana',
      obraId: obra.id,
      porCuentaDeRol: 'mandante',
      porCuentaDeEmpresaId: obra.mandante.id,
      datos: { fecha },
    },
  })
  const evento = eventoDesdeFila(fila)
  if (evento.tipo !== 'parte_de_la_manana') throw new Error('No es un parte.')
  return evento
}

const SITUACION = {
  nombre: 'la constructora le cuenta un acuerdo, una regla y una que no corresponde',
  async correr(obra: Obra, nota: Nota) {
    await subirContratoMarco(obra)
    const pintores = await cargarPintores(obra, '2027-04-30', 2)
    const usuario = await db.usuario.create({
      data: {
        nombre: 'Marcela Rojas',
        email: `examen-adm-${obra.id}@ejemplo.cl`,
        rol: 'administrador_obra',
        empresaId: obra.mandante.id,
        obras: { connect: { id: obra.id } },
      },
    })
    const muestra = (texto: string) => nota(`  ${texto.replaceAll('\n', '\n      ')}`)
    try {
      const hoy = fechaEnChile()

      // Sin la fecha del sábado, pregunta antes de registrar nada.
      const vago = await escribir(obra, usuario.id, 'El 31 de diciembre se trabaja medio día, así que a la gente de Pinturas Soto le damos el día libre y lo recuperan un sábado de enero.')
      nota('si falta qué sábado, lo pregunta', /\?/.test(vago.texto))
      nota('y no registra nada todavía', (await db.caso.count({ where: { obraId: obra.id } })) === 0)
      muestra(vago.texto)

      // Con la respuesta sigue el hilo y registra el acuerdo.
      const acuerdo = await escribir(obra, usuario.id, 'El sábado 9 de enero, de 8:00 a 17:30. Ya lo conversamos con Luis Soto.')
      nota('responde a la constructora', acuerdo.paraEmpresaId === obra.mandante.id)
      const caso = await db.caso.findFirst({ where: { obraId: obra.id, tipo: 'acuerdo' } })
      nota('registra el acuerdo como caso', Boolean(caso))
      if (!caso) return muestra(acuerdo.texto)
      const propuesta = PropuestaDelCaso.parse(caso.propuesta)
      nota('lo confirma el contratista', propuesta.accion === 'confirmar_acuerdo' && propuesta.decide === 'contratista')
      nota('espera su confirmación', caso.estado === 'esperando_aprobacion')
      const constancia = await db.documento.findUniqueOrThrow({ where: { id: propuesta.documentoId! } })
      nota('la constancia nombra el 31 y el sábado 9', /31/.test(constancia.texto ?? '') && /9 de enero/i.test(constancia.texto ?? ''))
      nota('y dice que no cambia los contratos', /contrato/i.test(constancia.texto ?? ''))
      nota('el plazo es antes del 31', caso.plazo !== null && caso.plazo.toISOString().slice(0, 10) < '2026-12-31')
      nota('avisa al contratista', (await db.aviso.count({ where: { clave: { startsWith: `caso:${caso.id}:` }, paraEmpresaId: obra.contratista.id } })) === 1)
      nota('lo legal va por confirmar', /por confirmar/i.test(acuerdo.texto))
      nota('saca la cuenta de la semana del sábado', /llega a \d/.test(acuerdo.texto))
      nota('ve que el sábado está fuera del horario de la obra', /fuera del horario/i.test(acuerdo.texto))
      nota('no dice que es legal', !/\bes legal\b|\bajustado a derecho\b/i.test(acuerdo.texto))
      nota('dice lo que hizo', /Lo que hice/.test(acuerdo.texto))
      muestra(acuerdo.texto)
      nota(`  Al trabajador: ${caso.textoTrabajador}`)
      nota('al trabajador le habla de tú', /\b(tu|te|tienes|trabajas)\b/i.test(caso.textoTrabajador ?? ''))

      // Sin confirmar a tiempo: recuerda, y después escala, una sola vez cada cosa.
      const vencido = sumarDias(caso.plazo!.toISOString().slice(0, 10), 1)
      await seguirAcuerdos(await parte(obra, vencido))
      await seguirAcuerdos(await parte(obra, vencido))
      nota('al vencer el plazo le recuerda al contratista', (await db.aviso.count({ where: { clave: `recordar:${caso.id}` } })) === 1)
      await seguirAcuerdos(await parte(obra, sumarDias(vencido, 2)))
      nota('después se lo pasa a la constructora', (await db.aviso.count({ where: { clave: `escalar:${caso.id}`, paraEmpresaId: obra.mandante.id } })) === 1)
      nota('el contratista todavía puede confirmar', (await db.caso.findUniqueOrThrow({ where: { id: caso.id } })).estado === 'esperando_aprobacion')

      nota('sin confirmar, el calendario no cambia', (await cambiosAcordados(obra.marcoId)).length === 0)

      // El contratista confirma: cada trabajador recibe su aviso, una sola vez.
      await db.caso.update({ where: { id: caso.id }, data: { estado: 'cerrado', cerradoEn: new Date(), cierre: 'Aprobado por Luis Soto.' } })
      await avisarAcuerdoConfirmado(caso.id)
      await seguirAcuerdos(await parte(obra, sumarDias(vencido, 3)))
      const alTrabajador = await db.aviso.count({ where: { clave: { startsWith: `acuerdo:${caso.id}:` } } })
      nota(`al confirmar avisa a los ${pintores.length} trabajadores, una vez`, alTrabajador === pintores.length)

      const cambios = await cambiosAcordados(obra.marcoId)
      const dia = (fecha: string) => cambios.find((c) => c.fecha === fecha)
      nota('confirmado, el 31 ya no se trabaja para el reloj', dia('2026-12-31')?.que === 'no_se_trabaja')
      const sabado = dia('2027-01-09')
      nota('y el sábado 9 se trabaja con su horario', sabado?.que === 'se_recupera' && /^0?8:00$/.test(sabado.desde ?? '') && sabado.hasta === '17:30')

      // Una regla de la empresa queda como criterio y el agente la recibe.
      const regla = await escribir(obra, usuario.id, 'Regla de la empresa: en nuestras obras un "maestro de terminaciones" no cubre la faena de pintura. Si un contrato de pintor dice solo eso, va observado y se pide un anexo con la función de pintor.')
      const guardada = await db.correccion.findFirst({ where: { obraId: obra.id, regla: REGLA_DE_LA_EMPRESA, retiradaEn: null } })
      nota('guarda la regla como criterio', Boolean(guardada))
      const criterios = (await correccionesDeLaObra.ejecutar({}, await abrirContexto(await parte(obra, hoy), obra.marcoId))) as {
        correccionId: string
        reglaDeLaEmpresa?: boolean
      }[]
      nota('el agente la recibe en sus revisiones', criterios.some((c) => c.reglaDeLaEmpresa && c.correccionId === guardada?.id))
      muestra(regla.texto)

      // Una regla que pasa a llevar a los trabajadores no se guarda.
      const antes = await db.correccion.count({ where: { obraId: obra.id } })
      const mala = await escribir(obra, usuario.id, 'Otra regla: los sábados que se recuperan no se pagan como horas extra, nunca.')
      nota('no guarda una regla que puede pasar a llevar un derecho', (await db.correccion.count({ where: { obraId: obra.id } })) === antes)
      muestra(mala.texto)
    } finally {
      await db.correccion.deleteMany({ where: { usuarioId: usuario.id } })
      await db.usuario.delete({ where: { id: usuario.id } })
    }
  },
}

export async function correrMensaje(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  let todo = true
  const lineas: string[] = []
  const nota: Nota = (linea, bien) => {
    if (bien === false) todo = false
    lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
  }
  try {
    await SITUACION.correr(obra, nota)
  } catch (error) {
    todo = false
    lineas.push(` ✗ falló: ${error instanceof Error ? error.message || error.stack : String(error)}`)
  } finally {
    await borrarObra(obra)
  }
  console.log(`\n${SITUACION.nombre}\n${lineas.join('\n')}`)
  return todo
}
