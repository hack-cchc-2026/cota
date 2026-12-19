import 'dotenv/config'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { db } from '../lib/db'
import { correrAsistencia } from './asistencia'
import { correrCierre } from './cierre'
import { cargarCasos, type Caso } from './casos'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'
import { correrPlazos } from './plazos'

// Corre los casos con el agente de verdad, sobre una obra que se crea y se borra aquí mismo.
// Uso: pnpm examen, pnpm examen 05 08 para correr solo esos casos, pnpm examen asistencia para las
// situaciones del control diario, pnpm examen cierre para las del cierre de mes o pnpm examen plazos
// para cuando el contratista no responde.

async function rendir(obra: Obra, caso: Caso) {
  const inicio = Date.now()
  const { id } = await db.asignacion.create({
    data: {
      contratoMarco: { connect: { id: obra.marcoId } },
      trabajador: {
        create: {
          ...caso.trabajador,
          contratistaId: obra.contratista.id,
          enlace: `examen-${obra.id}-${caso.id}`,
        },
      },
    },
  })
  const documentos: { documentoId: string; asignacionId: string }[] = []
  for (const documento of caso.documentos) {
    documentos.push({ documentoId: await subir(obra, documento, id), asignacionId: id })
  }

  let error: string | null = null
  try {
    await procesar(obra, 'documentos_recibidos', { documentos })
  } catch (e) {
    error = (e as Error).message
  }
  const { veredicto, veredictoRazon, hallazgos } = await db.asignacion.findUniqueOrThrow({
    where: { id },
    include: { hallazgos: true },
  })
  return {
    caso,
    acierta: !error && veredicto === caso.esperado,
    veredicto,
    razon: veredictoRazon,
    hallazgos,
    error,
    segundos: Math.round((Date.now() - inicio) / 1000),
  }
}

function mostrar({ caso, acierta, veredicto, razon, hallazgos, error, segundos }: Awaited<ReturnType<typeof rendir>>) {
  console.log(`\n${acierta ? 'ACIERTA' : 'FALLA  '}  ${caso.id}  (${segundos} s)`)
  console.log(`  esperado: ${caso.esperado} · agente: ${veredicto ?? 'sin veredicto'}`)
  if (!acierta) console.log(`  motivo esperado: ${caso.motivo}`)
  if (error) console.log(`  error: ${error}`)
  if (razon) console.log(`  razón del agente: ${razon}`)
  for (const h of hallazgos) console.log(`  - ${h.regla} (${h.gravedad}, ${h.origen}): ${h.descripcion}`)
}

async function correrCasos(casos: Caso[], almacen: string): Promise<boolean> {
  if (casos.length === 0) throw new Error('No hay casos con esos números.')
  const obra = await montarObra(almacen)
  try {
    await subirContratoMarco(obra)
    const resultados = await Promise.all(casos.map((caso) => rendir(obra, caso)))
    resultados.forEach(mostrar)
    const aciertos = resultados.filter((r) => r.acierta).length
    console.log(`\nExamen: ${aciertos} de ${resultados.length} casos.`)
    return aciertos === resultados.length
  } finally {
    await borrarObra(obra)
  }
}

async function main() {
  const pedidos = process.argv.slice(2)
  const almacen = await mkdtemp(path.join(tmpdir(), 'examen-'))
  process.env['ALMACEN_DIR'] = almacen
  try {
    const bien =
      pedidos[0] === 'asistencia'
        ? await correrAsistencia(almacen)
        : pedidos[0] === 'cierre'
          ? await correrCierre(almacen)
          : pedidos[0] === 'plazos'
            ? await correrPlazos(almacen)
            : await correrCasos(cargarCasos(pedidos), almacen)
    if (!bien) process.exitCode = 1
  } finally {
    await rm(almacen, { recursive: true, force: true })
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
