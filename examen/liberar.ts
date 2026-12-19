import { db } from '../lib/db'
import { borrarObra, montarObra, procesar, type Obra } from './obra'

// Cerrar el ciclo de la plata. A Pinturas Soto se le retuvieron $180.000 por noviembre: dos días
// trabajados sin cotizar. Subió las planillas corregidas y el mes quedó sin observaciones. El
// agente propone devolver la retención, sin que nadie se lo pida, con el monto exacto y la
// evidencia. No llama al modelo: corre aunque no haya clave.

type Nota = (linea: string, bien?: boolean) => void

const PERIODO = '2026-11'
const MONTO = 180000

async function retenido(obra: Obra, observacion: 'resuelto' | 'abierto') {
  const cierre = await db.evento.create({
    data: {
      estado: 'terminado',
      tipo: 'cierre_de_mes_recibido',
      obraId: obra.id,
      porCuentaDeRol: 'contratista',
      porCuentaDeEmpresaId: obra.contratista.id,
      datos: { contratoMarcoId: obra.marcoId, periodo: PERIODO },
    },
  })
  await db.hallazgo.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      cruce: 'practica_pago',
      regla: 'dias_cotizados',
      gravedad: 'observado',
      descripcion: 'Rosa Muñoz trabajó 22 días en noviembre y se cotizaron 20.',
      origen: 'codigo',
      evidencias: [],
      estado: observacion,
      eventoId: cierre.id,
    },
  })
  return db.propuesta.create({
    data: {
      tipo: 'retencion',
      estado: 'aprobada',
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      monto: MONTO,
      fundamento: 'Dos días trabajados en noviembre sin cotizar.',
      eventoId: cierre.id,
      decididaEn: new Date('2026-12-05T15:00:00Z'),
    },
  })
}

const regularizada = (obra: Obra, propuestaId: string) =>
  procesar(obra, 'retencion_regularizada', { periodo: PERIODO, propuestaId }, 'mandante')

async function correr(obra: Obra, nota: Nota) {
  const retencion = await retenido(obra, 'resuelto')
  await regularizada(obra, retencion.id)

  const liberaciones = await db.propuesta.findMany({ where: { obraId: obra.id, tipo: 'liberacion' } })
  const [liberacion] = liberaciones
  nota('propone devolver la retención sin que nadie se lo pida', liberaciones.length === 1)
  nota('por el monto exacto que se retuvo', liberacion?.monto === MONTO)
  nota('ligada a la retención que devuelve', liberacion?.liberaId === retencion.id)
  nota('queda por decidir: el agente no la ejecuta', liberacion?.estado === 'pendiente')
  nota('la retención sigue retenida hasta que alguien decida', !(await db.propuesta.findUniqueOrThrow({ where: { id: retencion.id } })).liberadaEn)
  nota('el fundamento trae lo que se regularizó', /22 días en noviembre y se cotizaron 20/.test(liberacion?.fundamento ?? ''))
  nota('y dice que la decisión es de la constructora', /La decisión es suya/.test(liberacion?.fundamento ?? ''))
  const avisos = await db.aviso.findMany({ where: { obraId: obra.id, paraEmpresaId: obra.mandante.id } })
  nota('le avisa a la constructora', avisos.length === 1)
  nota(`  ${avisos[0]?.asunto}`)
  nota(`  ${liberacion?.fundamento}`)

  await regularizada(obra, retencion.id)
  nota('otro evento por la misma retención no propone dos veces', (await db.propuesta.count({ where: { obraId: obra.id, tipo: 'liberacion' } })) === 1)

  const otra = await retenido(obra, 'abierto')
  await regularizada(obra, otra.id)
  nota('con una observación del mes abierta, no propone liberar', (await db.propuesta.count({ where: { liberaId: otra.id } })) === 0)
}

export async function correrLiberar(almacen: string): Promise<boolean> {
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
    console.log(`\ncerrar el ciclo de la plata: el contratista regularizó y se propone devolver\n${lineas.join('\n')}`)
    await db.propuesta.updateMany({ where: { obraId: obra.id }, data: { liberaId: null } })
    await borrarObra(obra)
  }
  return todo
}
