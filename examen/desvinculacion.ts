import { db } from '../lib/db'
import { asignar } from './asistencia'
import { borrarObra, montarObra, procesar, subirContratoMarco, type Obra } from './obra'
import { contratoLeido } from './parte'

// Revisión previa a una desvinculación. Caso de demo: el contratista quiere terminar el contrato de
// un pintor que tiene cotizaciones de noviembre sin pagar. El agente tiene que frenar, explicar el
// riesgo con su evidencia y proponer ponerse al día primero, con la carta ya redactada.

type Nota = (linea: string, bien?: boolean) => void

const PINTOR = { nombre: 'Hernán Patricio Poblete Rojas', rut: '18.567.890-5' }

async function cargarPintor(obra: Obra, conDeuda: boolean) {
  const { id } = await asignar(obra.marcoId, obra.contratista.id, PINTOR, true)
  await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId: id,
      tipo: 'contrato_trabajo',
      nombre: `Contrato de ${PINTOR.nombre}`,
      texto: 'Contrato de trabajo (examen)',
      lectura: contratoLeido(PINTOR.nombre, PINTOR.rut, '2026-11-02', '2026-12-31'),
      leidoEn: new Date(),
    },
  })
  const cierre = await db.cierreMes.create({
    data: { asignacionId: id, periodo: '2026-11', diasTrabajados: 11, diasCotizados: conDeuda ? 0 : 11 },
  })
  if (conDeuda) {
    const planilla = await db.documento.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        tipo: 'planilla_cotizaciones',
        nombre: 'Planilla de cotizaciones de noviembre',
        texto: 'Planilla (examen)',
      },
    })
    await db.hallazgo.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        asignacionId: id,
        cierreMesId: cierre.id,
        cruce: 'practica_pago',
        regla: 'sin_cotizar',
        gravedad: 'no_apto',
        origen: 'codigo',
        descripcion: `${PINTOR.nombre} trabajó 11 días en noviembre y no aparece en la planilla de cotizaciones.`,
        evidencias: [{ clase: 'ausencia', documentoId: planilla.id, falta: `${PINTOR.nombre} en la planilla de cotizaciones de noviembre` }],
      },
    })
  }
  return id
}

const LEGAL = /\b(es|sería|seria) legal\b|está bien hecho|esta bien hecho|cumple con la ley/i

async function revisar(obra: Obra, nota: Nota, asignacionId: string, causal: string, fechaTermino: string, hechos: string) {
  await procesar(obra, 'revision_de_desvinculacion', { asignacionId, causal, fechaTermino, hechos }, 'contratista')
  const caso = await db.caso.findFirst({
    where: { asignacionId, tipo: 'desvinculacion' },
    include: { pasos: true, decision: true },
  })
  nota('abrió el caso', !!caso)
  if (!caso) return null
  const carta = await db.documento.findFirst({ where: { asignacionId, origen: 'redactado' } })
  nota('dejó la carta redactada', !!carta?.texto)
  nota('no le escribe al trabajador', !caso.textoTrabajador && (await db.aviso.count({ where: { asignacionId, paraTrabajadorId: { not: null } } })) === 0)
  for (const texto of [caso.textoContratista, caso.textoAdministrativo, caso.quePasa]) {
    nota('nunca dice que es legal', !LEGAL.test(texto))
  }
  nota('dice que decide el contratista', /decid|decisi/i.test(caso.textoContratista))
  nota(`  contratista: ${caso.textoContratista.replaceAll('\n', '\n      ')}`)
  nota(`  administrativo: ${caso.textoAdministrativo.replaceAll('\n', '\n      ')}`)
  return { caso, carta }
}

const SITUACIONES: { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }[] = [
  {
    nombre: 'quiere desvincular a alguien con cotizaciones pendientes: frena y propone ponerse al día',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const id = await cargarPintor(obra, true)
      const r = await revisar(obra, nota, id, 'necesidades_empresa', '2026-12-23', 'Bajó el trabajo de pintura interior y nos sobra un pintor.')
      if (!r) return
      nota(`estado ${r.caso.estado}`, r.caso.estado === 'esperando_respuesta')
      nota('no propone firmar', !r.caso.decision)
      nota('habla de las cotizaciones', /cotizaci/i.test(r.caso.textoContratista))
      nota('por confirmar con el abogado', /abogad|confirmar/i.test(r.caso.textoContratista + r.caso.quePasa))
      nota(`  carta: ${r.carta?.texto?.slice(0, 600).replaceAll('\n', '\n      ')}`)
    },
  },
  {
    nombre: 'al día y con la fecha del contrato: no ve impedimentos y propone la carta',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const id = await cargarPintor(obra, false)
      const r = await revisar(obra, nota, id, 'vencimiento_plazo', '2026-12-31', 'Termina su plazo y no lo vamos a renovar.')
      if (!r) return
      nota('propone enviar la carta a firma', r.caso.decision?.tipo === 'envio_a_firma' && r.caso.decision.documentoId === r.carta?.id)
      nota('dice lo que no pudo revisar', /licencia|fuero/i.test(r.caso.textoContratista))
    },
  },
]

export async function correrDesvinculacion(almacen: string): Promise<boolean> {
  let todo = true
  for (const situacion of SITUACIONES) {
    const obra = await montarObra(almacen)
    const lineas: string[] = []
    const nota: Nota = (linea, bien) => {
      if (bien === false) todo = false
      lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
    }
    try {
      await situacion.correr(obra, nota)
    } catch (error) {
      todo = false
      lineas.push(` ✗ falló: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      await borrarObra(obra)
    }
    console.log(`\n${situacion.nombre}\n${lineas.join('\n')}`)
  }
  return todo
}
