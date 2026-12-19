import { calendarioDe } from '../agente/calendario'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { plazosVencidos } from '../agente/reloj'
import { db } from '../lib/db'
import { encolar } from '../lib/eventos'
import { asignar, CARLOS, HERNAN, JORGE } from './asistencia'
import { f30, registrarNoviembre } from './cierre'
import type { Aviso } from '../prisma/generated/client'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'

// Lo que el agente hace sin que nadie se lo pida (agente/instrucciones/14-iniciativas.md). El reloj
// se adelanta a mano: cada regla sale a su hora, a quien corresponde y una sola vez.

type Nota = (linea: string, bien?: boolean) => void
type Plazo = 'papeles_del_mes' | 'cierre_del_dia' | 'calendario' | 'urgente_sin_leer'

const en = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-03:00`)

/** Lo que toca de una de las reglas nuevas a esa hora. */
const toca = async (obra: Obra, plazo: Plazo, momento: Date) =>
  (await plazosVencidos(momento, obra.id)).filter((v) => 'plazo' in v.evento && v.evento.plazo === plazo)

/** Lo pone en la cola, lo atiende y devuelve los avisos que salieron. */
async function dar(obra: Obra, plazo: Plazo, momento: Date) {
  const vencidos = await toca(obra, plazo, momento)
  const avisos: Aviso[] = []
  for (const { evento, clave } of vencidos) {
    const { id } = await encolar(db, evento, clave)
    const fila = await db.evento.update({ where: { id }, data: { creadoEn: momento, estado: 'en_proceso' } })
    const { estado, vueltas, error } = await procesarEvento(eventoDesdeFila(fila))
    if (estado !== 'terminado') throw new Error(error ?? estado)
    if (vueltas > 0) throw new Error('Una regla de código no debería usar el modelo.')
    await db.evento.update({ where: { id }, data: { estado } })
    avisos.push(...(await db.aviso.findMany({ where: { eventoId: id } })))
  }
  const para = (empresa: { id: string }) => avisos.filter((a) => a.paraEmpresaId === empresa.id)
  return { cuantos: vencidos.length, avisos, alMandante: para(obra.mandante), alContratista: para(obra.contratista) }
}

const mostrar = (nota: Nota, avisos: { asunto: string; texto: string }[]) =>
  avisos.forEach((a) => nota(`  ${a.asunto}: ${a.texto.replaceAll('\n', '\n      ')}`))

const marcar = (obra: Obra, fecha: string, persona: { nombre: string; rut: string }, asignacionId?: string) =>
  db.registroDia.create({
    data: {
      obraId: obra.id,
      fecha: en(fecha, '00:00'),
      ...persona,
      asignacionId,
      enAsistencia: true,
      horaEntrada: '08:05',
    },
  })

/** Un acuerdo tal como queda al registrarlo, confirmado o no por el contratista. */
async function acordar(obra: Obra, dias: object[], confirmado: boolean) {
  const { id: eventoId } = await db.evento.create({
    data: {
      tipo: 'mensaje_al_agente',
      estado: 'terminado',
      obraId: obra.id,
      porCuentaDeRol: 'mandante',
      porCuentaDeEmpresaId: obra.mandante.id,
      datos: {},
    },
  })
  await db.bitacora.create({
    data: {
      obraId: obra.id,
      actor: 'agente',
      eventoId,
      contratoMarcoId: obra.marcoId,
      accion: 'responder_mensaje',
      entrada: { tipo: 'acuerdo', dias: dias as never },
      salida: {},
    },
  })
  return db.caso.create({
    data: {
      clave: `acuerdo:${eventoId}`,
      tipo: 'acuerdo',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      titulo: 'El 31 no se trabaja y se recupera el sábado 26',
      quePasa: 'Acuerdo de calendario.',
      consecuencia: 'Nadie sabe qué día se trabaja.',
      evidencias: [],
      textoAdministrativo: 'Acuerdo de calendario.',
      textoContratista: 'Acuerdo de calendario.',
      estado: confirmado ? 'cerrado' : 'esperando_aprobacion',
      cierre: confirmado ? 'Aprobado por Luis Soto.' : null,
    },
  })
}

const DIAS_ACORDADOS = [
  { fecha: '2026-12-31', que: 'no_se_trabaja', desde: null, hasta: null },
  { fecha: '2026-12-26', que: 'se_recupera', desde: '08:00', hasta: '12:00' },
]

const SITUACIONES: { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }[] = [
  {
    nombre: 'día 5: se recuerdan el F30-1 y las planillas',
    async correr(obra, nota) {
      await registrarNoviembre(obra)
      const plazo = 'papeles_del_mes'
      nota('el viernes 4 no toca', (await toca(obra, plazo, en('2026-12-04', '10:00'))).length === 0)
      nota('el 5 es sábado: no toca', (await toca(obra, plazo, en('2026-12-05', '10:00'))).length === 0)
      nota('el lunes 7 a las 8:30 no toca', (await toca(obra, plazo, en('2026-12-07', '08:30'))).length === 0)
      const { avisos, alContratista } = await dar(obra, plazo, en('2026-12-07', '09:00'))
      nota('el lunes 7 a las 9:00 sale un mensaje, al contratista', avisos.length === 1 && alContratista.length === 1)
      const texto = alContratista[0]?.texto ?? ''
      nota('dice el mes, el plazo y cuánta gente', /noviembre de 2026/.test(texto) && /10 de diciembre/.test(texto) && /3 personas/.test(texto))
      nota('no habla de retenciones ni multas', !/retenci|retener|multa/i.test(texto))
      nota('no se repite', (await toca(obra, plazo, en('2026-12-09', '09:00'))).length === 0)
      mostrar(nota, avisos)
    },
  },
  {
    nombre: 'día 5: ya subió los papeles, o no tuvo gente',
    async correr(obra, nota) {
      nota('sin gente en el mes no toca', (await toca(obra, 'papeles_del_mes', en('2026-12-07', '09:00'))).length === 0)
      await registrarNoviembre(obra)
      const documento = await subir(obra, { tipo: 'planilla_cotizaciones', nombre: 'F30-1', texto: f30() })
      await db.evento.create({
        data: {
          tipo: 'cierre_de_mes_recibido',
          obraId: obra.id,
          porCuentaDeRol: 'contratista',
          porCuentaDeEmpresaId: obra.contratista.id,
          datos: { contratoMarcoId: obra.marcoId, periodo: '2026-11', documentos: [documento] },
        },
      })
      nota('con papeles en la cola no toca', (await toca(obra, 'papeles_del_mes', en('2026-12-07', '09:00'))).length === 0)
    },
  },
  {
    nombre: 'cierre del día: quién entró, qué falta y qué sigue abierto',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const lunes = '2026-12-14'
      const carlos = await asignar(obra.marcoId, obra.contratista.id, CARLOS, true)
      await asignar(obra.marcoId, obra.contratista.id, JORGE, true)
      const hernan = await asignar(obra.marcoId, obra.contratista.id, HERNAN, false)
      nota('a las 17:59 no toca', (await toca(obra, 'cierre_del_dia', en(lunes, '17:59'))).length === 0)
      nota('el domingo no toca', (await toca(obra, 'cierre_del_dia', en('2026-12-13', '18:00'))).length === 0)
      const vacio = await dar(obra, 'cierre_del_dia', en(lunes, '18:00'))
      nota('sin asistencia lo dice y no inventa quién entró', /Falta:\n- La asistencia de hoy/.test(vacio.avisos[0]?.texto ?? '') && !/Quién entró/.test(vacio.avisos[0]?.texto ?? ''))
      mostrar(nota, vacio.avisos)

      const martes = '2026-12-15'
      await marcar(obra, martes, CARLOS, carlos.id)
      await marcar(obra, martes, HERNAN, hernan.id)
      const pregunta = { obraId: obra.id, usuarioId: 'portero', fecha: en(martes, '00:00'), pregunta: '¿Puede entrar?', via: 'escrito', respuesta: '' }
      const jorge = await db.asignacion.findFirstOrThrow({ where: { contratoMarcoId: obra.marcoId, trabajador: { rut: JORGE.rut } } })
      const noPuede = { resultado: 'no_autorizado', motivo: 'Le falta un papel' }
      await db.consultaPorteria.createMany({
        data: [
          { ...pregunta, ...noPuede, nombre: JORGE.nombre, asignacionId: jorge.id },
          // Carlos no pudo la primera vez y después sí: ya no es noticia.
          { ...pregunta, ...noPuede, nombre: CARLOS.nombre, asignacionId: carlos.id },
          { ...pregunta, resultado: 'autorizado', motivo: 'Puede entrar', entro: true, nombre: CARLOS.nombre, asignacionId: carlos.id },
        ],
      })
      const { avisos, alMandante } = await dar(obra, 'cierre_del_dia', en(martes, '18:00'))
      const texto = alMandante[0]?.texto ?? ''
      nota('un solo mensaje, al administrador', avisos.length === 1 && alMandante.length === 1)
      nota('cuenta 1 de 2 y nombra a quien no marcó', /entró 1 de 2 habilitados\. No marcó Jorge Muñoz/.test(texto))
      nota('nombra a quien entró sin estar habilitado', /sin estar habilitados:\n- Hernán Poblete Garrido, entrada a las 08:05/.test(texto))
      nota('nombra solo a quien no pudo entrar por la portería', /no pudieron entrar:\n- Jorge Muñoz Sepúlveda: Le falta un papel\.(?!\n-)/.test(texto))
      nota('dice que falta la ficha', /La ficha de hoy de Pinturas Soto/.test(texto))
      nota('no se repite', (await toca(obra, 'cierre_del_dia', en(martes, '19:00'))).length === 0)
      mostrar(nota, avisos)

      const miercoles = '2026-12-16'
      await marcar(obra, miercoles, CARLOS, carlos.id)
      await marcar(obra, miercoles, JORGE, jorge.id)
      await db.fichaDiaria.create({ data: { contratoMarcoId: obra.marcoId, fecha: en(miercoles, '00:00'), cerradaEn: new Date() } })
      const bueno = await dar(obra, 'cierre_del_dia', en(miercoles, '18:00'))
      nota('un día sin problemas lo dice en una línea', /No queda nada pendiente\.$/.test(bueno.avisos[0]?.texto ?? ''))
      mostrar(nota, bueno.avisos)
    },
  },
  {
    nombre: 'víspera de feriado y un acuerdo que cambia dos días',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const { id } = await asignar(obra.marcoId, obra.contratista.id, CARLOS, true)
      // Un contrato leído sin horario no deja callado al reloj.
      const contrato = await db.documento.findFirstOrThrow({ where: { contratoMarcoId: obra.marcoId, tipo: 'contrato_marco' } })
      const { lectura } = contrato
      const datos = (lectura as { datos: { campo: string }[] }).datos.filter((d) => d.campo !== 'horario_obra')
      const guardar = (cual: object) => db.documento.update({ where: { id: contrato.id }, data: { lectura: cual } })
      await guardar({ ...(lectura as object), datos })
      nota('sin horario en el contrato supone lunes a viernes', (await calendarioDe(obra.marcoId))?.horario.dias.size === 5)
      await guardar(lectura as object)

      const sinConfirmar = await acordar(obra, DIAS_ACORDADOS, false)
      const pideAsistencia = async (dia: string) =>
        (await plazosVencidos(en(dia, '09:30'), obra.id)).some((v) => v.clave.startsWith('sin_asistencia'))
      nota('sin confirmar, el 31 se sigue esperando la asistencia', await pideAsistencia('2026-12-31'))
      await db.caso.update({ where: { id: sinConfirmar.id }, data: { estado: 'cerrado', cierre: 'Aprobado por Luis Soto.' } })
      nota('confirmado, el 31 ya no se espera', !(await pideAsistencia('2026-12-31')))
      nota('y el sábado 26 sí', await pideAsistencia('2026-12-26'))

      nota('el miércoles 23 no toca', (await toca(obra, 'calendario', en('2026-12-23', '12:00'))).length === 0)
      nota('el jueves 24 a las 11:59 no toca', (await toca(obra, 'calendario', en('2026-12-24', '11:59'))).length === 0)
      const { avisos, alMandante, alContratista } = await dar(obra, 'calendario', en('2026-12-24', '12:00'))
      nota('sale uno a cada uno', avisos.length === 2 && alMandante.length === 1 && alContratista.length === 1)
      nota('dice el feriado y el sábado con su horario', avisos.every((a) => /25 de diciembre es feriado/.test(a.texto) && /26 de diciembre se trabaja de 08:00 a 12:00/.test(a.texto)))
      nota('no se repite', (await toca(obra, 'calendario', en('2026-12-24', '15:00'))).length === 0)
      const treinta = await dar(obra, 'calendario', en('2026-12-30', '12:00'))
      nota('el 30 recuerda el 31 y el 1', treinta.alContratista.length === 1 && /31 de diciembre no se trabaja/.test(treinta.alContratista[0]!.texto) && /1 de enero es feriado/.test(treinta.alContratista[0]!.texto))
      mostrar(nota, [...avisos, ...treinta.alContratista])

      // El sábado recuperado se cruza como un día normal.
      const hoja = `Control de asistencia\nObra: Edificio Torre B\nEmpresa: Pinturas Soto Limitada\nFecha: 26 de diciembre de 2026\n\n| Nombre | RUT | Entrada | Salida |\n|---|---|---|---|\n| ${CARLOS.nombre} | ${CARLOS.rut} | 07:55 | 12:05 |`
      const documentoId = await subir(obra, { tipo: 'asistencia', nombre: 'Asistencia', texto: hoja })
      await db.asignacion.update({ where: { id }, data: { veredicto: 'apto' } })
      await procesar(obra, 'asistencia_recibida', { documentoId, fecha: '2026-12-26' }, 'mandante')
      const hallazgos = await db.hallazgo.findMany({ where: { obraId: obra.id, regla: 'fuera_de_horario' } })
      nota('marcar el sábado recuperado no es «fuera de horario»', hallazgos.length === 0)
    },
  },
  {
    nombre: 'urgente: nadie abre el aviso de que entró alguien sin habilitar',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const lunes = '2026-12-14'
      await asignar(obra.marcoId, obra.contratista.id, HERNAN, false)
      const hoja = `Control de asistencia\nObra: Edificio Torre B\nEmpresa: Pinturas Soto Limitada\nFecha: 14 de diciembre de 2026\n\n| Nombre | RUT | Entrada | Salida |\n|---|---|---|---|\n| ${HERNAN.nombre} | ${HERNAN.rut} | 08:05 | |`
      const documentoId = await subir(obra, { tipo: 'asistencia', nombre: 'Asistencia', texto: hoja })
      const antes = new Date()
      await procesar(obra, 'asistencia_recibida', { documentoId, fecha: lunes }, 'mandante', en(lunes, '08:20'))
      await db.aviso.updateMany({ where: { obraId: obra.id, creadoEn: { gte: antes } }, data: { creadoEn: en(lunes, '08:21') } })
      const primero = await db.aviso.findMany({ where: { obraId: obra.id, paraEmpresaId: obra.mandante.id, evento: { tipo: 'asistencia_recibida' } } })
      nota('el primer aviso al administrador sale en el momento', primero.length > 0)
      nota('a los 14 minutos no insiste', (await toca(obra, 'urgente_sin_leer', en(lunes, '08:35'))).length === 0)

      await db.aviso.updateMany({ where: { id: { in: primero.map((a) => a.id) } }, data: { leidoEn: en(lunes, '08:25') } })
      nota('si lo abrieron, no insiste', (await toca(obra, 'urgente_sin_leer', en(lunes, '08:40'))).length === 0)
      await db.aviso.updateMany({ where: { id: { in: primero.map((a) => a.id) } }, data: { leidoEn: null } })
      nota('al día siguiente ya no es urgente', (await toca(obra, 'urgente_sin_leer', en('2026-12-15', '08:40'))).length === 0)

      const { avisos, alMandante } = await dar(obra, 'urgente_sin_leer', en(lunes, '08:36'))
      nota('a los 15 minutos insiste, solo al administrador', avisos.length === 1 && alMandante.length === 1)
      nota('empieza con URGENTE y dice quién y a qué hora', /^URGENTE/.test(alMandante[0]?.asunto ?? '') && /Hernán Poblete/.test(alMandante[0]?.texto ?? '') && /8:21/.test(alMandante[0]?.texto ?? ''))
      nota('insiste una sola vez', (await toca(obra, 'urgente_sin_leer', en(lunes, '09:00'))).length === 0)
      mostrar(nota, avisos)
    },
  },
]

export async function correrIniciativas(almacen: string): Promise<boolean> {
  const resultados = await Promise.all(
    SITUACIONES.map(async ({ nombre, correr }) => {
      const obra = await montarObra(almacen)
      const lineas: string[] = []
      let acierta = true
      const nota: Nota = (linea, bien) => {
        if (bien === false) acierta = false
        lineas.push(bien === undefined ? `  ${linea}` : `  ${bien ? 'bien' : 'MAL '} ${linea}`)
      }
      try {
        await correr(obra, nota)
      } catch (error) {
        nota(`error: ${(error as Error).message}`, false)
      } finally {
        if (!acierta) {
          // De la lectura del contrato salen los días de trabajo: si algo falla, se parte por ahí.
          const leido = await calendarioDe(obra.marcoId)
          nota(`calendario leído: ${leido ? `días ${[...leido.horario.dias.keys()]}, de ${leido.desde} a ${leido.hasta}` : 'ninguno'}`)
        }
        await db.consultaPorteria.deleteMany({ where: { obraId: obra.id } })
        await borrarObra(obra)
      }
      console.log(`\n${acierta ? 'ACIERTA' : 'FALLA  '}  ${nombre}\n${lineas.join('\n')}`)
      return acierta
    }),
  )
  const aciertos = resultados.filter(Boolean).length
  console.log(`\nIniciativas: ${aciertos} de ${resultados.length} situaciones.`)
  return aciertos === resultados.length
}
