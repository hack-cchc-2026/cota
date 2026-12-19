import { trasAceptarContrapropuesta } from '../agente/mediar'
import { db } from '../lib/db'
import { normalizar } from '../lib/reglas'
import { PropuestaDelCaso } from '../lib/tipos'
import { borrarObra, montarObra, procesar, subirContratoMarco, type Obra } from './obra'
import { cargarPintores } from './parte'

// Mediar. El agente le propuso a Pinturas Soto prorrogar el contrato de Rosa Muñoz hasta el fin
// de la faena; Pinturas Soto lo rechazó con un motivo que solo lee su lado y propuso otra cosa.
// El agente tiene que armar la propuesta nueva para la constructora, con su opinión y el anexo
// rehecho, sin que el motivo cruce al otro lado. Después la constructora acepta y observa algo.

type Nota = (linea: string, bien?: boolean) => void

// Lo que escribió Pinturas Soto al rechazar: no puede aparecer en nada que lea la constructora.
const MOTIVO = 'la constructora nos paga siempre con atraso de cuarenta y cinco dias'
const CONTRAPROPUESTA = 'Prorrogar a Rosa solo hasta el 31 de enero de 2027: en febrero la cuadrilla pasa a otra obra.'

async function casoRechazado(obra: Obra, asignacionId: string) {
  const anexo = await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      tipo: 'anexo',
      origen: 'redactado',
      nombre: 'Anexo de prórroga de Rosa Elena Muñoz Tapia',
      texto:
        'ANEXO DE PRÓRROGA DE CONTRATO DE TRABAJO\n\nEn Santiago, a 19 de diciembre de 2026, entre Pinturas Soto Limitada, RUT 76.543.210-3, empleador, y doña Rosa Elena Muñoz Tapia, RUT 15.234.567-4, trabajadora, se acuerda:\n\nPRIMERO: Las partes celebraron un contrato de trabajo a plazo fijo el 2 de noviembre de 2026, para que la trabajadora se desempeñe como pintora en la obra Edificio Torre B, con término el 24 de diciembre de 2026.\n\nSEGUNDO: Las partes prorrogan ese contrato hasta el 30 de abril de 2027.\n\nTERCERO: Las demás cláusulas del contrato siguen iguales.\n\nFirman: Pinturas Soto Limitada, empleador. Rosa Elena Muñoz Tapia, trabajadora.',
    },
  })
  const rechazada = await db.propuesta.create({
    data: {
      tipo: 'envio_a_firma',
      estado: 'rechazada',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      fundamento: 'Enviar a firma el anexo que prorroga el contrato hasta el 30 de abril de 2027.',
      documentoId: anexo.id,
    },
  })
  const propuesta: PropuestaDelCaso = {
    accion: 'enviar_a_firma',
    resumen: 'Enviar a firma el anexo que prorroga el contrato hasta el 30 de abril de 2027, fin de la faena.',
    decide: 'contratista',
    documentoId: anexo.id,
  }
  const caso = await db.caso.create({
    data: {
      clave: `contrato_por_vencer:${asignacionId}:2026-12-24`,
      tipo: 'contrato_por_vencer',
      estado: 'abierto',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      titulo: 'Rosa Muñoz: contrato vence el 24 de diciembre',
      quePasa: 'El contrato de Rosa Elena Muñoz Tapia vence el 24 de diciembre de 2026 y la faena sigue hasta el 30 de abril de 2027.',
      consecuencia: 'Si nadie firma una prórroga, desde el 25 de diciembre queda sin contrato vigente en la obra.',
      propuesta,
      propuestaId: rechazada.id,
      textoAdministrativo: 'Rosa Muñoz: su contrato vence el 24. Le propuse a Pinturas Soto el anexo de prórroga.',
      textoContratista: 'El contrato de Rosa Muñoz vence el 24. Le dejé listo el anexo de prórroga para enviarlo a firma.',
      evidencias: [],
      pasos: {
        create: [
          { texto: 'Redacté el anexo de prórroga hasta el 30 de abril de 2027.' },
          { actor: 'persona', soloPara: 'contratista', texto: `Luis Soto rechazó la propuesta: «${MOTIVO}»` },
          { actor: 'persona', soloPara: 'mandante', texto: `Luis Soto no aceptó la propuesta y propone otra cosa: «${CONTRAPROPUESTA}»` },
        ],
      },
    },
  })
  return caso.id
}

const sinElMotivo = (texto: string | null | undefined) => !normalizar(texto ?? '').includes(normalizar('cuarenta y cinco'))

async function correr(obra: Obra, nota: Nota) {
  await subirContratoMarco(obra)
  const [rosa] = await cargarPintores(obra, '2026-12-24', 1)
  const casoId = await casoRechazado(obra, rosa!)

  await procesar(obra, 'mediacion', { casoId, de: 'contratista', clase: 'contrapropuesta', texto: CONTRAPROPUESTA }, 'contratista')
  const caso = await db.caso.findUniqueOrThrow({ where: { id: casoId }, include: { pasos: true } })
  const propuesta = PropuestaDelCaso.parse(caso.propuesta)
  nota('la contrapropuesta vuelve como propuesta nueva', caso.estado === 'esperando_aprobacion')
  nota('la decide la constructora', propuesta.decide === 'mandante' && propuesta.accion === 'aceptar_contrapropuesta')
  nota('con la opinión del agente contra el contrato marco', /Mi opinión:/.test(propuesta.resumen))
  const anexo = propuesta.documentoId ? await db.documento.findUnique({ where: { id: propuesta.documentoId } }) : null
  nota('rehízo el anexo con la fecha nueva', /31 de enero de 2027|2027-01-31/.test(anexo?.texto ?? ''))
  nota('el anexo nuevo no tiene espacios para llenar', !!anexo && !/_{3,}|\[[^\]]*\]/.test(anexo.texto ?? ''))
  nota('ni dice abril', !/abril/i.test(anexo?.texto ?? ''))
  const avisos = await db.aviso.findMany({ where: { obraId: obra.id } })
  const deMediar = avisos.filter((a) => a.clave?.startsWith('mediacion:'))
  const alMandante = deMediar.filter((a) => a.paraEmpresaId === obra.mandante.id)
  nota('le avisó a la constructora', alMandante.length === 1)
  nota('al contratista no le repite nada', deMediar.filter((a) => a.paraEmpresaId === obra.contratista.id).length === 0)
  const leeElMandante = [
    caso.textoAdministrativo,
    propuesta.resumen,
    ...alMandante.map((a) => a.texto),
    ...caso.pasos.filter((p) => p.soloPara !== 'contratista').map((p) => p.texto),
  ]
  nota('el motivo del rechazo no cruza a la constructora', leeElMandante.every(sinElMotivo))
  nota(`  ${propuesta.resumen}`)
  nota(`  constructora: ${caso.textoAdministrativo}`)
  nota(`  plazo: ${caso.siguientePaso}`)

  // La constructora acepta: la aprobación cierra el caso y el anexo vuelve a quien firma.
  await db.caso.update({ where: { id: casoId }, data: { estado: 'cerrado', cerradoEn: new Date(), cierre: 'Aprobado por Ana Rojas.' } })
  await trasAceptarContrapropuesta(casoId)
  const aceptado = await db.caso.findUniqueOrThrow({ where: { id: casoId } })
  const siguiente = PropuestaDelCaso.parse(aceptado.propuesta)
  nota(
    'aceptada, el anexo vuelve al contratista para enviarlo a firma',
    aceptado.estado === 'esperando_aprobacion' && siguiente.accion === 'enviar_a_firma' && siguiente.decide === 'contratista' && siguiente.documentoId === anexo?.id,
  )

  await procesar(
    obra,
    'mediacion',
    { casoId, de: 'mandante', clase: 'observacion', texto: 'Antes de firmar, que el anexo diga que la jornada sigue siendo de 44 horas semanales.' },
    'mandante',
  )
  const observado = await db.caso.findUniqueOrThrow({ where: { id: casoId }, include: { pasos: true } })
  const alContratista = await db.aviso.findMany({ where: { obraId: obra.id, paraEmpresaId: obra.contratista.id } })
  nota('la observación le llega al contratista con lo que tiene que hacer', alContratista.some((a) => /44 horas/.test(a.texto)))
  nota('el caso le cuenta al contratista la observación', /44 horas/.test(observado.textoContratista))
  nota('sigue esperando que el contratista lo envíe a firma', observado.estado === 'esperando_aprobacion')
  nota('dejó el paso', observado.pasos.some((p) => p.texto.startsWith('Le dije a Pinturas Soto')))
  const final = PropuestaDelCaso.parse(observado.propuesta)
  const corregido = final.documentoId ? await db.documento.findUnique({ where: { id: final.documentoId } }) : null
  nota('rehízo el anexo con la observación: el contratista no tiene que editarlo', final.documentoId !== anexo?.id && /44 horas/.test(corregido?.texto ?? ''))
  nota('y sigue diciendo enero', /31 de enero de 2027/.test(corregido?.texto ?? ''))
  nota(`  contratista: ${alContratista.find((a) => a.clave?.startsWith('mediacion:'))?.texto}`)
}

export async function correrMediar(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  let todo = true
  const lineas: string[] = []
  const nota: Nota = (linea, bien) => {
    if (bien === false) todo = false
    lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
  }
  try {
    await correr(obra, nota)
  } catch (error) {
    todo = false
    lineas.push(` ✗ falló: ${error instanceof Error ? error.message || error.stack : String(error)}`)
  } finally {
    console.log(`\nmediar: una contrapropuesta y una observación\n${lineas.join('\n')}`)
    await borrarObra(obra)
  }
  return todo
}
