import { readFileSync } from 'node:fs'
import path from 'node:path'
import { adelantarUnDia } from '../agente/adelantar'
import { abrirContexto } from '../agente/contexto'
import { proponerSuspensiones } from '../agente/suspension'
import { suspensionesVigentes } from '../lib/porteria/suspension'
import { asignar } from './asistencia'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { aprobarPropuesta } from '../lib/casos/decidir'
import { fechaEnChile, sumarDias } from '../lib/reglas'
import { db } from '../lib/db'
import { borrarObra, montarObra, procesar, type Obra } from './obra'
import { cargarPintores, PINTORES } from './parte'

// El ciclo de un caso hasta cerrarlo, sin el modelo: detecta, prepara el anexo, se aprueba, nadie
// firma, recuerda, escala y, cuando llega la firma, la comprueba y cierra. El caso parte ya abierto
// con su anexo (abrirlo lo redacta el modelo); lo demás lo hace el código.

type Nota = (linea: string, bien?: boolean) => void

const VENCE = '2026-12-24'
const ROSA = PINTORES[0]!

async function correr(obra: Obra, nota: Nota, contratistaId: string) {
  // El contrato marco ya leído, con la faena hasta el 30 de abril de 2027.
  await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      tipo: 'contrato_marco',
      nombre: 'Contrato marco',
      lectura: JSON.parse(readFileSync(path.join(process.cwd(), 'examen', 'fichas', 'contrato-marco.json'), 'utf8')),
      leidoEn: new Date(),
    },
  })
  const [asignacionId] = await cargarPintores(obra, VENCE, 1)
  const anexo = await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      tipo: 'anexo',
      origen: 'redactado',
      nombre: `Anexo de prórroga – ${ROSA.nombre}`,
      texto: `Anexo de contrato de trabajo. Se prorroga el contrato de ${ROSA.nombre} hasta el 30 de abril de 2027.`,
    },
  })
  const resumen = 'Enviar a firma el anexo que prorroga su contrato hasta el 30 de abril de 2027.'
  const fila = await db.propuesta.create({
    data: { tipo: 'envio_a_firma', obraId: obra.id, contratoMarcoId: obra.marcoId, asignacionId, fundamento: resumen, documentoId: anexo.id },
  })
  const caso = await db.caso.create({
    data: {
      clave: `contrato_por_vencer:${asignacionId}:${VENCE}`,
      tipo: 'contrato_por_vencer',
      estado: 'esperando_aprobacion',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      titulo: `${ROSA.nombre}: contrato vence el 24 de diciembre`,
      quePasa: 'Su contrato vence antes de que termine la faena.',
      consecuencia: 'Si no se firma la prórroga, desde el 25 no puede entrar.',
      propuesta: { accion: 'enviar_a_firma', decide: 'contratista', resumen, documentoId: anexo.id },
      propuestaId: fila.id,
      plazo: new Date('2026-12-21T00:00:00Z'),
      textoAdministrativo: 'Te preparé el anexo de prórroga.',
      textoContratista: 'Te preparé el anexo de prórroga para que quede en orden.',
      evidencias: [],
      pasos: { create: { texto: `Te preparé «${anexo.nombre}» para que quede en orden.` } },
    },
  })
  const estado = async () => db.caso.findUniqueOrThrow({ where: { id: caso.id }, include: { pasos: { orderBy: { creadoEn: 'asc' } } } })
  const avisos = async (tipo: string) => db.aviso.findMany({ where: { obraId: obra.id, tipo: tipo as never } })

  await aprobarPropuesta({ tipo: 'usuario', usuarioId: contratistaId, rol: 'contratista', empresaId: obra.contratista.id }, 'Luis Soto', caso.id)
  let ahora = await estado()
  nota(`al aprobar, el anexo sale a firma y el caso sigue abierto (${ahora.estado})`, ahora.estado === 'esperando_respuesta' && !ahora.cerradoEn)

  await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-21' }, 'mandante')
  ahora = await estado()
  const recordatorios = await avisos('recordatorio')
  nota(`sin firma al vencer el plazo, le recuerda al contratista (${recordatorios.length} recordatorio)`, recordatorios.length === 1 && recordatorios[0]!.paraEmpresaId === obra.contratista.id)
  nota(`  «${ahora.pasos.at(-1)?.texto}»`)

  await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-22' }, 'mandante')
  ahora = await estado()
  const escalamientos = await avisos('escalamiento')
  nota(`sigue sin firma: lo escala a la constructora (${ahora.estado})`, ahora.estado === 'escalado' && escalamientos.length === 1 && escalamientos[0]!.paraEmpresaId === obra.mandante.id)
  nota(`  «${ahora.pasos.at(-1)?.texto}»`)

  const trabajador = await db.asignacion.findUniqueOrThrow({ where: { id: asignacionId }, select: { trabajadorId: true } })
  await db.firmaElectronica.create({
    data: { documentoId: anexo.id, firmante: 'trabajador', trabajadorId: trabajador.trabajadorId, huella: 'examen' },
  })
  await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-23' }, 'mandante')
  ahora = await estado()
  nota(`con la firma del trabajador, comprueba y cierra (${ahora.estado})`, ahora.estado === 'cerrado' && /Comprobé que/.test(ahora.pasos.at(-1)?.texto ?? ''))
  nota(`  «${ahora.pasos.at(-1)?.texto}»`)

  await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-24' }, 'mandante')
  ahora = await estado()
  nota('cerrado por la firma, no se vuelve a abrir al día siguiente', ahora.estado === 'cerrado')
  await db.firmaElectronica.deleteMany({ where: { documentoId: anexo.id } })
}

/** «Adelantar un día» en la demo: dos clics bastan para ver el recordatorio y el escalamiento. */
async function adelantar(obra: Obra, nota: Nota, administradorId: string) {
  const hoy = fechaEnChile(new Date())
  const caso = await db.caso.create({
    data: {
      clave: `examen-adelantar:${obra.id}`,
      tipo: 'ingreso_impedido',
      estado: 'abierto',
      siguientePaso: 'Recordatorio al administrativo de obra para que apruebe el ingreso; si sigue sin respuesta, aviso al administrador de obra.',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      titulo: 'Falta el contrato de un pintor',
      quePasa: 'Se le pidió el contrato al contratista.',
      consecuencia: 'Sin contrato no puede entrar.',
      plazo: new Date(`${sumarDias(hoy, 1)}T00:00:00Z`),
      textoAdministrativo: 'Pedí el contrato.',
      textoContratista: 'Le pedí el contrato.',
      evidencias: [],
    },
  })
  const quien = { tipo: 'usuario' as const, usuarioId: administradorId, rol: 'administrador_obra' as const, empresaId: obra.mandante.id }
  const clic = async () => {
    await adelantarUnDia(quien, obra.id)
    const fila = await db.evento.findFirstOrThrow({ where: { obraId: obra.id, estado: 'pendiente', clave: { startsWith: 'adelantar:' } } })
    await db.evento.update({ where: { id: fila.id }, data: { estado: 'en_proceso' } })
    const resultado = await procesarEvento(eventoDesdeFila(fila))
    return db.caso.findUniqueOrThrow({ where: { id: caso.id }, include: { pasos: { orderBy: { creadoEn: 'asc' } } } })
      .then((c) => ({ ...c, resultado: resultado.estado }))
  }
  let ahora = await clic()
  const recordatorio = await db.aviso.findFirst({ where: { obraId: obra.id, tipo: 'recordatorio', clave: { startsWith: `caso:${caso.id}:` } } })
  nota(`primer clic: un caso abierto que espera a la constructora se le recuerda a ella, sin el modelo (${ahora.resultado})`, ahora.pasos.at(-1)?.clave === `recordar:${caso.id}` && recordatorio?.paraEmpresaId === obra.mandante.id && ahora.siguientePaso === 'Aviso al administrador de obra.')
  nota(`  «${ahora.pasos.at(-1)?.texto}»`)
  ahora = await clic()
  nota(`segundo clic: lo escala a la constructora (${ahora.estado})`, ahora.estado === 'escalado' && ahora.pasos.at(-1)?.clave === `escalar:${caso.id}`)
  nota(`  «${ahora.pasos.at(-1)?.texto}»`)
  let rechazado = false
  await adelantarUnDia({ ...quien, rol: 'administrativo_obra' }, obra.id).catch(() => (rechazado = true))
  nota('el administrativo no puede adelantar el día', rechazado)
}

/** Alguien trabajó sin estar habilitado: se suspende su ingreso y, cuando se regulariza, se levanta. */
async function suspender(obra: Obra, nota: Nota, administradorId: string) {
  const hoy = fechaEnChile(new Date())
  const persona = { nombre: 'Hernán Poblete Garrido', rut: '18.567.890-6' }
  const { id: asignacionId } = await asignar(obra.marcoId, obra.contratista.id, persona, false)
  const registro = await db.registroDia.create({
    data: { obraId: obra.id, fecha: new Date(`${hoy}T00:00:00Z`), ...persona, asignacionId, enAsistencia: true },
  })
  const evento = await db.evento.create({
    data: { estado: 'en_proceso', tipo: 'asistencia_recibida', obraId: obra.id, porCuentaDeRol: 'mandante', porCuentaDeEmpresaId: obra.mandante.id, datos: { fecha: hoy, documentoId: 'examen' } },
  })
  const contexto = await abrirContexto(eventoDesdeFila(evento), obra.marcoId)
  const hallazgo = {
    regla: 'no_habilitado',
    registroDiaId: registro.id,
    descripcion: `${persona.nombre}, RUT ${persona.rut}, marcó entrada a las 08:02 y su ingreso no está aprobado.`,
    evidencias: [],
  }
  await proponerSuspensiones(contexto, hoy, [hallazgo])
  await proponerSuspensiones(contexto, hoy, [hallazgo])
  const verCaso = () =>
    db.caso.findFirstOrThrow({ where: { asignacionId, tipo: 'suspension_de_ingreso' }, include: { pasos: { orderBy: { creadoEn: 'asc' } }, decision: true } })
  let caso = await verCaso()
  const casos = await db.caso.count({ where: { asignacionId, tipo: 'suspension_de_ingreso' } })
  nota(`detecta que trabajó sin estar habilitado y propone suspender su ingreso (${caso.estado})`, caso.estado === 'esperando_aprobacion' && casos === 1 && caso.decision?.tipo === 'suspension' && caso.decision.estado === 'pendiente')
  nota(`  la radio dirá: «${caso.decision?.fundamento.split('. ')[0]}»`)
  const leeElContratista = [caso.textoContratista, caso.siguientePaso ?? '', ...caso.pasos.filter((p) => p.soloPara !== 'mandante').map((p) => p.texto)].join(' ')
  nota('sin aprobar, lo que escribe el agente no le adelanta la suspensión al contratista', !/suspen/i.test(leeElContratista))
  nota('sin aprobar, la portería todavía no la aplica', !(await suspensionesVigentes([asignacionId])).has(asignacionId))

  const admin = { tipo: 'usuario' as const, usuarioId: administradorId, rol: 'administrador_obra' as const, empresaId: obra.mandante.id }
  await aprobarPropuesta(admin, 'Rodrigo Valdés', caso.id)
  caso = await verCaso()
  const avisos = await db.aviso.findMany({ where: { clave: { startsWith: `suspender_ingreso:${caso.id}` } } })
  nota(`al aprobar, la portería ya no lo deja pasar y avisa a las dos partes (${avisos.length} avisos)`, (await suspensionesVigentes([asignacionId])).has(asignacionId) && avisos.length === 2 && caso.estado === 'esperando_respuesta')
  nota(`  «${caso.pasos.at(-1)?.texto}»`)

  await procesar(obra, 'parte_de_la_manana', { fecha: hoy, soloSeguimiento: true }, 'mandante')
  caso = await verCaso()
  nota('mientras no se regularice, la suspensión sigue', caso.estado === 'esperando_respuesta')

  await db.asignacion.update({ where: { id: asignacionId }, data: { ingreso: 'aprobado' } })
  await procesar(obra, 'parte_de_la_manana', { fecha: hoy, soloSeguimiento: true }, 'mandante')
  caso = await verCaso()
  nota(`al regularizarse, lo comprueba y propone levantarla (${caso.estado})`, caso.estado === 'esperando_aprobacion' && /^Comprobé/.test(caso.pasos.at(-1)?.texto ?? ''))
  nota(`  «${caso.pasos.at(-1)?.texto}»`)
  await aprobarPropuesta(admin, 'Rodrigo Valdés', caso.id)
  caso = await verCaso()
  nota(`al aprobar, la levanta y cierra el caso (${caso.estado})`, caso.estado === 'cerrado' && !!caso.decision?.liberadaEn && !(await suspensionesVigentes([asignacionId])).has(asignacionId))
  nota(`  «${caso.pasos.at(-1)?.texto}»`)
}

export async function correrCiclo(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  const lineas: string[] = []
  let todo = true
  const nota: Nota = (linea, bien) => {
    if (bien === false) todo = false
    lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
  }
  const usuarios = await Promise.all([
    db.usuario.create({ data: { nombre: 'Luis Soto', email: `examen-ciclo-${obra.id}@ejemplo.cl`, rol: 'contratista', empresaId: obra.contratista.id } }),
    db.usuario.create({ data: { nombre: 'Rodrigo Valdés', email: `examen-ciclo-adm-${obra.id}@ejemplo.cl`, rol: 'administrador_obra', empresaId: obra.mandante.id, obras: { connect: { id: obra.id } } } }),
  ])
  try {
    await correr(obra, nota, usuarios[0].id)
    await adelantar(obra, nota, usuarios[1].id)
    await suspender(obra, nota, usuarios[1].id)
  } catch (error) {
    todo = false
    nota(`falló: ${(error as Error).message}`, false)
  } finally {
    await db.firmaElectronica.deleteMany({ where: { documento: { obraId: obra.id } } })
    await db.bitacora.deleteMany({ where: { obraId: obra.id } })
    await db.usuario.deleteMany({ where: { id: { in: usuarios.map((u) => u.id) } } })
    await borrarObra(obra)
  }
  console.log(`\n${todo ? 'ACIERTA' : 'FALLA  '}  el ciclo de un caso hasta cerrarlo\n${lineas.join('\n')}`)
  return todo
}
