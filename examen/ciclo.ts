import { readFileSync } from 'node:fs'
import path from 'node:path'
import { adelantarUnDia } from '../agente/adelantar'
import { abrirContexto } from '../agente/contexto'
import { proponerSuspensiones } from '../agente/suspension'
import { suspensionesVigentes } from '../lib/porteria/suspension'
import { partesDe } from '../app/_ui/retencion'
import { estimarMontoEnRiesgo, porcentajesDeRiesgo } from '../lib/riesgo'
import { asignar, HERNAN, JORGE } from './asistencia'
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
  // El plazo de firma cuenta desde el día real de la aprobación; los partes de abajo tienen fechas
  // fijas, así que se deja como si se hubiera aprobado el 19.
  await db.caso.update({ where: { id: caso.id }, data: { plazo: new Date('2026-12-21T00:00:00Z') } })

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

/**
 * El cierre de noviembre por su camino real: llega la planilla sin una persona, el plazo ya venció y
 * el agente deja propuesta la retención, pendiente, con su fundamento y su cálculo. Sin el modelo,
 * la termina el código. El monto tiene que ser el mismo del monto en riesgo de la obra.
 */
async function retener(obra: Obra, nota: Nota) {
  const conDias = [
    { ...JORGE, dias: 21, sueldo: 950_000 },
    { ...HERNAN, dias: 11, sueldo: 640_000 },
  ]
  for (const { dias, sueldo, ...persona } of conDias) {
    const { id } = await asignar(obra.marcoId, obra.contratista.id, persona, true)
    await db.asignacion.update({ where: { id }, data: { sueldo } })
    const fechas = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 30 - i)))
      .filter((f) => f.getUTCDay() % 6 !== 0)
      .slice(0, dias)
    await db.registroDia.createMany({
      data: fechas.map((fecha) => ({ obraId: obra.id, fecha, ...persona, asignacionId: id, enAsistencia: true })),
    })
  }
  const fila = { ...JORGE, dias: '21', monto: '', ilegibles: [], pagina: 1, texto: `${JORGE.nombre} ${JORGE.rut} 21` }
  const { id: planilla } = await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      tipo: 'planilla_cotizaciones',
      nombre: 'Planilla de cotizaciones - noviembre 2026',
      leidoEn: new Date(),
      lectura: {
        clase: 'planilla_cotizaciones',
        periodo: '2026-11',
        empresa: obra.contratista.razonSocial,
        empresaRut: obra.contratista.rut,
        obra: '',
        encabezado: { pagina: 1, texto: 'Noviembre de 2026' },
        deudas: [],
        filas: [fila],
      },
    },
  })
  await procesar(obra, 'cierre_de_mes_recibido', { periodo: '2026-11', documentos: [planilla] }, 'contratista')
  const propuestas = await db.propuesta.findMany({ where: { contratoMarcoId: obra.marcoId, tipo: 'retencion' } })
  const [propuesta] = propuestas
  const cierres = await db.cierreMes.findMany({
    where: { periodo: '2026-11', asignacion: { contratoMarcoId: obra.marcoId } },
    include: { asignacion: { select: { sueldo: true } } },
  })
  // La cuenta del semáforo de la obra y de /riesgo, sobre lo que dejó guardado el cierre.
  const enRiesgo = estimarMontoEnRiesgo(
    cierres.map((c) => ({ sueldo: c.asignacion.sueldo, diasTrabajados: c.diasTrabajados, diasCotizados: c.diasCotizados })),
    porcentajesDeRiesgo(),
  ).monto
  nota(
    `propone una retención pendiente, a nombre del agente (${propuestas.length} propuesta, ${propuesta?.estado})`,
    propuestas.length === 1 && propuesta?.estado === 'pendiente' && propuesta.decididaPorId === null,
  )
  nota(
    `el monto es el mismo del monto en riesgo de la obra (${propuesta?.monto} y ${enRiesgo})`,
    !!propuesta?.monto && propuesta.monto === enRiesgo,
  )
  const { razon, calculo } = partesDe(propuesta?.fundamento ?? '')
  nota(
    'el porqué nombra lo que no calza y la ley que lo permite',
    /Hernán Poblete Garrido/.test(razon) && /F30-1/.test(razon) && /183-C|Dictamen/.test(razon),
  )
  nota(
    'el cálculo va línea por línea y dice que los porcentajes están por confirmar',
    calculo.some((l) => /11 días trabajados sin cotizar/.test(l)) && calculo.some((l) => /por confirmar/.test(l)) && /^Total: \$/.test(calculo.at(-1) ?? ''),
  )
  for (const linea of [razon, ...calculo]) nota(`  ${linea.split('\n').join(' / ')}`)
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
    await retener(obra, nota)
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
