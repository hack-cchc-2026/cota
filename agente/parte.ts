import { db } from '../lib/db'
import { explicarRiesgoTemprano, fechaConAno, fechaEnChile, fechaLarga, ordenarPorConsecuencia, planDeCasos, sumarDias } from '../lib/reglas'
import { PropuestaDelCaso, type Evento, type ResultadoDeEvento } from '../lib/tipos'
import { anotar, correrBucle } from './bucle'
import { seguirAcuerdos } from './acuerdos'
import { cierreDeAusencias } from './ausencias'
import { abrirContexto, alcanceDe } from './contexto'
import { correccionesDeLaObra, legajoDelTrabajador } from './herramientas/consultar'
import { abrirCaso, darSeguimiento, redactarBorrador } from './herramientas/casos'
import { quienResponde } from './casos'
import { faltoElModelo } from './modelo'
import { seguirSinModelo } from './seguimiento-sin-modelo'
import { sistemaDeCasos } from './sistema-casos'
import { riesgoTemprano } from './riesgo-temprano'
import { revisarSuspensiones } from './suspension'
import { prepararSituaciones, situacionesDe } from './situaciones'

type Parte = Extract<Evento, { tipo: 'parte_de_la_manana' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export const HERRAMIENTAS_DEL_PARTE = [
  correccionesDeLaObra,
  legajoDelTrabajador,
  redactarBorrador,
  abrirCaso,
  darSeguimiento,
]

/**
 * Mira los próximos días de la obra, abre o actualiza un caso por cada cosa que viene y le deja al
 * administrador de obra un plan corto: qué ya quedó listo y qué necesita a alguien.
 */
export async function parteDeLaManana(evento: Parte): Promise<Salida> {
  const obra = await db.obra.findFirst({
    where: { AND: [{ id: evento.obraId }, alcanceDe(evento).obras] },
    include: {
      contratosMarco: {
        where: { asignaciones: { some: { ingreso: 'aprobado' } } },
        select: { id: true },
      },
    },
  })
  if (!obra || evento.porCuentaDe.rol !== 'mandante') {
    throw new Error('La obra no existe o no es de esta constructora.')
  }

  const salidas = await Promise.all(
    obra.contratosMarco.map(({ id }) => revisarMarco(evento, id)),
  )
  await seguirAcuerdos(evento)
  if (!evento.soloSeguimiento) await entregarParte(evento, obra)
  return {
    estado: salidas.some((s) => s.estado !== 'terminado') ? 'tope_de_vueltas' : 'terminado',
    vueltas: salidas.reduce((total, s) => total + s.vueltas, 0),
  }
}

async function revisarMarco(evento: Parte, contratoMarcoId: string): Promise<Salida> {
  const contexto = await abrirContexto(evento, contratoMarcoId)
  await revisarSuspensiones(contexto, evento.fecha)
  const estado = await prepararSituaciones(contexto, evento.fecha)
  const { situaciones } = estado
  const todos = await db.caso.findMany({
    where: { contratoMarcoId },
    include: {
      pasos: { orderBy: { creadoEn: 'asc' } },
      asignacion: { include: { trabajador: true } },
      decision: { include: { documento: { include: { firmas: true } } } },
    },
  })
  const casos: typeof todos = []
  for (const caso of todos) {
    // Ya no tiene ingreso en la obra: no queda nada que pedir por él ni se renovó ningún papel.
    if (
      caso.estado !== 'cerrado' &&
      CIERRE[caso.tipo] &&
      caso.asignacion &&
      caso.asignacion.ingreso !== 'aprobado'
    ) {
      await cerrarResuelto(contexto, caso, 'sin_ingreso')
      casos.push({ ...caso, estado: 'cerrado' as const })
    } else if (caso.cierre === 'sin_ingreso' && situaciones.has(caso.clave)) {
      // Le volvieron a aprobar el ingreso y lo que estaba pendiente sigue igual.
      await db.caso.update({
        where: { id: caso.id },
        data: { estado: 'abierto', cerradoEn: null, cierre: null },
      })
      casos.push({ ...caso, estado: 'abierto' as const })
    } else if (caso.estado !== 'cerrado' && caso.decision?.documento?.enviadoAFirmaEn) {
      // Salir a firma no cierra el caso: lo cierra la firma del trabajador, comprobada.
      const { documento } = caso.decision
      const firma = documento.firmas.find((f) => f.firmante === 'trabajador')
      if (firma) {
        const nombre = caso.asignacion?.trabajador.nombre ?? 'el trabajador'
        await cerrarResuelto(contexto, caso, 'firmado', `Comprobé que «${documento.nombre}» quedó firmado por ${nombre} el ${fechaLarga(fechaEnChile(firma.firmadaEn))}. Con eso queda en orden. Cierro el caso.`)
        casos.push({ ...caso, estado: 'cerrado' as const })
      } else if (caso.estado === 'esperando_aprobacion') {
        // Salió a firma desde el legajo, sin pasar por el caso: ya no hay nada que aprobar, falta la firma.
        const plazo = new Date(`${sumarDias(evento.fecha, DIAS_PARA_FIRMAR)}T00:00:00Z`)
        const siguientePaso = `Firma de ${caso.asignacion?.trabajador.nombre ?? 'el trabajador'}; si no firma, recordatorio a ${contexto.marco.contratista.razonSocial}.`
        await db.caso.update({ where: { id: caso.id }, data: { estado: 'esperando_respuesta', plazo, siguientePaso } })
        casos.push({ ...caso, estado: 'esperando_respuesta' as const, plazo })
      } else casos.push(caso)
    } else casos.push(caso)
  }
  const plan = planDeCasos({
    hoy: evento.fecha,
    situaciones: [...situaciones.keys()],
    casos: casos.map((c) => ({
      clave: c.clave,
      tipo: c.tipo,
      estado: c.estado,
      plazo: c.plazo?.toISOString().slice(0, 10) ?? null,
      recordado: c.pasos.some((p) => p.clave === `recordar:${c.id}`),
    })),
  })
  const porClave = new Map(casos.map((c) => [c.clave, c]))
  // Un documento que salió a firma y no se firma se sigue igual que cualquier plazo, aunque el
  // caso no sea de los que abre el parte (un anexo pedido al revisar el legajo, por ejemplo). Los
  // demás casos los siguen sus propios relojes, salvo cuando la demo adelanta un día.
  const enPlan = new Set([...plan.seguir.map((s) => s.clave), ...plan.cerrar.map((c) => c.clave)])
  for (const c of casos) {
    const plazo = c.plazo?.toISOString().slice(0, 10)
    if (enPlan.has(c.clave) || !plazo || plazo > evento.fecha) continue
    // «Adelantar un día» sigue cualquier caso que espera algo; el parte normal, solo las firmas.
    if (evento.soloSeguimiento ? !['abierto', 'esperando_respuesta', 'esperando_aprobacion'].includes(c.estado) : c.estado !== 'esperando_respuesta' || !c.decision?.documento?.enviadoAFirmaEn) continue
    const recordado = c.pasos.some((p) => p.clave === `recordar:${c.id}`)
    plan.seguir.push({ clave: c.clave, paso: recordado ? 'escalar' : 'recordar', motivo: 'sin_respuesta' })
  }
  for (const s of plan.seguir) {
    estado.seguir.set(s.clave, { casoId: porClave.get(s.clave)!.id, paso: s.paso, motivo: s.motivo })
  }
  for (const { clave, motivo } of plan.cerrar) {
    const caso = porClave.get(clave)!
    const comprobado =
      caso.tipo === 'ausencias_repetidas' && caso.asignacion
        ? await cierreDeAusencias(caso.asignacion.id, clave, caso.asignacion.trabajador.nombre, evento.fecha)
        : undefined
    await cerrarResuelto(contexto, caso, motivo, comprobado)
  }
  await anotar(contexto, 'revisar_proximos_dias', { fecha: evento.fecha }, plan)

  if (evento.soloSeguimiento) {
    await seguirSinModelo(contexto, porClave)
    return { estado: 'terminado', vueltas: 0 }
  }
  const porAbrir = plan.abrir.map((clave) => situaciones.get(clave)!)
  if (porAbrir.length === 0 && plan.seguir.length === 0) return { estado: 'terminado', vueltas: 0 }

  const { marco } = contexto
  // Los criterios van en el pedido: lo que una persona corrigió no puede depender de que el modelo
  // se acuerde de consultarlo.
  const criterios = await correccionesDeLaObra.ejecutar({}, contexto)
  const resumenDe = (c: (typeof casos)[number]) => ({
    clave: c.clave,
    titulo: c.titulo,
    estado: c.estado,
    quePasa: c.quePasa,
    propuesta: c.propuesta,
    plazo: c.plazo?.toISOString().slice(0, 10) ?? null,
    pasos: c.pasos.map((p) => `${p.creadoEn.toISOString().slice(0, 10)}: ${p.texto}`),
  })
  let salida: Salida
  try {
    salida = await correrBucle({
    contexto,
    herramientas: HERRAMIENTAS_DEL_PARTE,
    sistema: sistemaDeCasos(),
    pedido: JSON.stringify({
      evento: 'Parte de la mañana: lo que viene en los próximos días',
      hoy: evento.fecha,
      hoyEnPalabras: fechaLarga(evento.fecha),
      obra: marco.obra.nombre,
      constructora: marco.obra.mandante.razonSocial,
      contratista: marco.contratista.razonSocial,
      faena: marco.faena,
      criteriosDeLaObra: criterios,
      situaciones: porAbrir.map(({ evidencias: _, ...s }) => ({
        ...s,
        // Si el caso ya existía (por ejemplo, rechazaron la propuesta), lo que pasó hasta ahora.
        casoAnterior: porClave.has(s.clave) ? resumenDe(porClave.get(s.clave)!) : null,
      })),
      seguimientos: plan.seguir.map((s) => ({
        ...s,
        toca:
          s.paso === 'escalar'
            ? 'avisar al administrador de obra'
            : quienResponde(porClave.get(s.clave)!) === 'mandante'
              ? 'recordarle a la constructora, que es quien decide'
              : 'recordarle al contratista',
        caso: resumenDe(porClave.get(s.clave)!),
      })),
    }),
    loQueFalta: () => {
      const faltan = porAbrir.filter((s) => !estado.abiertos.has(s.clave)).map((s) => s.clave)
      const sinSeguir = plan.seguir.filter((s) => !estado.seguidos.has(s.clave)).map((s) => s.clave)
      if (faltan.length > 0) return `Falta abrir el caso de: ${faltan.join(', ')}.`
      return sinSeguir.length > 0 ? `Falta dar el seguimiento de: ${sinSeguir.join(', ')}.` : null
    },
  })
  } catch (error) {
    if (!faltoElModelo(error)) throw error
    console.error('El modelo no respondió en el parte; los seguimientos los da el código:', error)
    salida = { estado: porAbrir.length > 0 ? 'fallido' : 'terminado', vueltas: 0 }
  }
  // Recordar y escalar no dependen de que el modelo responda: el paso ya lo decidió el código.
  await seguirSinModelo(contexto, porClave)
  return salida
}

const DIAS_PARA_FIRMAR = 2

const SIN_INGRESO = (n: string) => `Comprobé que ${n} ya no tiene su ingreso aprobado en la obra: no queda nada que pedir. Cierro el caso.`

const CIERRE: Record<string, (nombre: string) => string> = {
  contrato_por_vencer: (n) => `Comprobé que el contrato de ${n} ya tiene otra fecha de término. Cierro el caso.`,
  termino_de_contrato: (n) => `Comprobé que el contrato de ${n} ya no termina en esa fecha. Cierro el caso.`,
  papel_por_vencer: (n) => `Comprobé que llegó el papel renovado de ${n}. Cierro el caso.`,
  ausencias_repetidas: (n) => `Comprobé que ${n} volvió a marcar en la obra. Cierro el caso.`,
}

/** Lo que se resolvió solo se cierra sin molestar a nadie, y queda escrito por qué. */
async function cerrarResuelto(
  contexto: Awaited<ReturnType<typeof abrirContexto>>,
  caso: { id: string; tipo: string; asignacion: { trabajador: { nombre: string } } | null },
  motivo: string,
  comprobado?: string,
) {
  const nombre = caso.asignacion?.trabajador.nombre ?? 'el trabajador'
  const texto =
    comprobado ??
    (motivo === 'sin_ingreso'
        ? SIN_INGRESO(nombre)
        : (CIERRE[caso.tipo] ?? (() => 'Comprobé que ya no hace falta. Cierro el caso.'))(nombre))
  await db.caso.update({
    where: { id: caso.id },
    data: { estado: 'cerrado', cerradoEn: new Date(), cierre: motivo, plazo: null, siguientePaso: null },
  })
  await db.pasoCaso.upsert({
    where: { clave: `cierre:${caso.id}` },
    update: {},
    create: { casoId: caso.id, texto, clave: `cierre:${caso.id}`, eventoId: contexto.evento.id },
  })
}

/** El parte lo escribe el código con lo que quedó en los casos: el modelo no lo puede inflar. */
async function entregarParte(evento: Parte, obra: { id: string; nombre: string; mandanteId: string }) {
  const casos = await db.caso.findMany({
    where: {
      obraId: obra.id,
      OR: [{ estado: { not: 'cerrado' } }, { pasos: { some: { eventoId: evento.id } } }],
    },
    include: {
      contratoMarco: { include: { contratista: true } },
      asignacion: { include: { trabajador: true } },
      pasos: { where: { eventoId: evento.id }, select: { id: true } },
    },
  })
  const quien = (c: (typeof casos)[number]) => c.contratoMarco?.contratista.razonSocial ?? 'la constructora'
  const cerrados = casos.filter((c) => c.estado === 'cerrado')
  const abiertos = casos.filter((c) => c.estado !== 'cerrado')

  // Una retención toca a un caso si es del mismo trabajador, o del contrato entero cuando el caso
  // tampoco es de nadie en particular.
  const retenciones = await db.propuesta.findMany({
    where: { obraId: obra.id, tipo: 'retencion', estado: { in: ['pendiente', 'aprobada'] }, liberadaEn: null },
    select: { contratoMarcoId: true, asignacionId: true, monto: true, estado: true },
  })
  const retencionDe = (c: (typeof casos)[number]) => {
    const suyas = retenciones.filter(
      (r) => r.contratoMarcoId === c.contratoMarcoId && r.asignacionId === c.asignacionId && (r.monto ?? 0) > 0,
    )
    if (suyas.length === 0) return null
    return {
      monto: suyas.reduce((total, r) => total + (r.monto ?? 0), 0),
      estado: suyas.some((r) => r.estado === 'aprobada') ? ('aprobada' as const) : ('pendiente' as const),
    }
  }
  const lugares = ordenarPorConsecuencia(
    evento.fecha,
    abiertos.map((c) => ({
      id: c.id,
      tipo: c.tipo,
      clave: c.clave,
      estado: c.estado,
      nombre: c.asignacion?.trabajador.nombre ?? null,
      contratista: c.contratoMarco?.contratista.razonSocial ?? null,
      plazo: c.plazo?.toISOString().slice(0, 10) ?? null,
      abiertoEn: c.abiertoEn.toISOString(),
      retencion: retencionDe(c),
    })),
  )
  await db.$transaction([
    ...lugares.map((l) => db.caso.update({ where: { id: l.id }, data: { orden: l.orden, porQueAhora: l.porQueAhora } })),
    db.caso.updateMany({ where: { id: { in: cerrados.map((c) => c.id) } }, data: { orden: null, porQueAhora: null } }),
  ])
  const porId = new Map(abiertos.map((c) => [c.id, c]))
  const enOrden = lugares.map((l) => ({ caso: porId.get(l.id)!, lugar: l }))
  const porAprobar = abiertos.filter((c) => c.estado === 'esperando_aprobacion')
  const escalados = abiertos.filter((c) => c.estado === 'escalado')
  const enMarcha = abiertos.filter(
    (c) => !porAprobar.includes(c) && !escalados.includes(c) && c.pasos.length > 0,
  )

  // Qué está pasando con el caso y a quién le toca, después del porqué de su lugar.
  const queSigue = (c: (typeof casos)[number]) => {
    const propuesta = PropuestaDelCaso.safeParse(c.propuesta).data
    if (c.estado === 'escalado') return 'Necesita que usted intervenga.'
    if (c.estado === 'esperando_aprobacion' && propuesta) {
      const decide = propuesta.decide === 'mandante' ? 'la decide usted' : `decide ${quien(c)}`
      return `Propongo: ${propuesta.resumen.replace(/\.$/, '')} (${decide}).`
    }
    const plazo = c.plazo ? ` Si no hay respuesta el ${fechaConAno(c.plazo.toISOString().slice(0, 10))}: ${c.siguientePaso ?? 'sigo yo'}` : ''
    return `${enMarcha.includes(c) ? 'Lo dejé en marcha hoy.' : 'Espera respuesta.'}${plazo}`
  }

  const enRiesgo = explicarRiesgoTemprano(await riesgoTemprano(alcanceDe(evento), obra.id, evento.fecha))

  const cuantas = (n: number) => (n === 1 ? 'una' : String(n))
  const partes = [
    cerrados.length > 0 && `${cuantas(cerrados.length)} ya ${cerrados.length === 1 ? 'se resolvió' : 'se resolvieron'}`,
    enMarcha.length > 0 && `${cuantas(enMarcha.length)} ${enMarcha.length === 1 ? 'la' : 'las'} dejé en marcha`,
    porAprobar.length > 0 &&
      `${cuantas(porAprobar.length)} ${porAprobar.length === 1 ? 'necesita' : 'necesitan'} una aprobación, con el documento ya redactado`,
    escalados.length > 0 && `${cuantas(escalados.length)} ${escalados.length === 1 ? 'necesita' : 'necesitan'} que usted intervenga`,
  ].filter(Boolean)
  const cabeza =
    casos.length === 0
      ? `En ${obra.nombre} no viene ${enRiesgo ? 'ningún plazo' : 'nada que necesite atención'} en los próximos días.`
      : `Hoy hay ${casos.length === 1 ? 'una cosa' : `${casos.length} cosas`} en ${obra.nombre}${partes.length > 0 ? `: ${partes.join('; ')}` : ''}.`
  const texto = [
    cabeza,
    '',
    ...(enOrden.length > 0
      ? [
          'En orden, por lo que pasa si nadie actúa:',
          ...enOrden.map(({ caso: c, lugar }) => `${lugar.orden}. ${c.titulo}. ${lugar.porQueAhora} ${queSigue(c)}`),
          '',
        ]
      : []),
    ...(cerrados.length > 0 ? ['Se resolvieron:', ...cerrados.map((c) => `- ${c.titulo}.`), ''] : []),
    ...(enRiesgo ? [enRiesgo] : []),
  ]
    .join('\n')
    .trim()

  const clave = `${evento.id}:parte`
  await db.aviso.upsert({
    where: { clave },
    update: { texto },
    create: {
      clave,
      tipo: 'aviso',
      obraId: obra.id,
      eventoId: evento.id,
      paraEmpresaId: obra.mandanteId,
      asunto: `Parte de la mañana del ${fechaLarga(evento.fecha)}`,
      texto,
    },
  })
}
