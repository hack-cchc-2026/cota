import 'dotenv/config'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { cargarCasos, cargarContratoMarco, type Caso } from './casos'

// Corre los casos con el agente de verdad, sobre una obra que se crea y se borra aquí mismo.
// Uso: pnpm examen, o pnpm examen 05 08 para correr solo esos casos.

type Obra = Awaited<ReturnType<typeof montarObra>>

async function montarObra(almacen: string) {
  const marca = Date.now()
  const empresa = (tipo: 'mandante' | 'contratista', razonSocial: string) =>
    db.empresa.create({ data: { tipo, rut: `examen-${tipo}-${marca}`, razonSocial } })
  const mandante = await empresa('mandante', 'Constructora Andes SpA')
  const contratista = await empresa('contratista', 'Pinturas Soto Limitada')
  const obra = await db.obra.create({
    data: {
      mandanteId: mandante.id,
      nombre: 'Edificio Torre B',
      contratosMarco: { create: { contratistaId: contratista.id } },
    },
    include: { contratosMarco: true },
  })
  return { id: obra.id, mandante, contratista, marcoId: obra.contratosMarco[0]!.id, almacen }
}

async function borrarObra({ id: obraId, mandante, contratista }: Obra) {
  await db.$transaction([
    db.bitacora.deleteMany({ where: { obraId } }),
    db.aviso.deleteMany({ where: { obraId } }),
    db.propuesta.deleteMany({ where: { obraId } }),
    db.hallazgo.deleteMany({ where: { obraId } }),
    db.documento.deleteMany({ where: { obraId } }),
    db.evento.deleteMany({ where: { obraId } }),
    db.asignacion.deleteMany({ where: { contratoMarco: { obraId } } }),
    db.trabajador.deleteMany({ where: { contratistaId: contratista.id } }),
    db.contratoMarco.deleteMany({ where: { obraId } }),
    db.obra.delete({ where: { id: obraId } }),
    db.empresa.deleteMany({ where: { id: { in: [mandante.id, contratista.id] } } }),
  ])
}

async function subir(
  obra: Obra,
  documento: { tipo: 'contrato_marco' | Caso['documentos'][number]['tipo']; nombre: string; texto: string },
  asignacionId?: string,
) {
  const { id } = await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      asignacionId,
      tipo: documento.tipo,
      nombre: documento.nombre,
      mime: 'text/plain',
    },
  })
  await writeFile(path.join(obra.almacen, `${id}.txt`), documento.texto)
  await db.documento.update({ where: { id }, data: { ruta: `${id}.txt` } })
  return id
}

async function procesar(obra: Obra, tipo: string, datos: object) {
  const fila = await db.evento.create({
    data: {
      tipo,
      obraId: obra.id,
      porCuentaDeRol: 'contratista',
      porCuentaDeEmpresaId: obra.contratista.id,
      datos: { contratoMarcoId: obra.marcoId, ...datos },
    },
  })
  const resultado = await procesarEvento(eventoDesdeFila(fila))
  if (resultado.estado !== 'terminado') throw new Error(resultado.error ?? resultado.estado)
}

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

async function main() {
  const casos = cargarCasos(process.argv.slice(2))
  if (casos.length === 0) throw new Error('No hay casos con esos números.')
  const almacen = await mkdtemp(path.join(tmpdir(), 'examen-'))
  process.env['ALMACEN_DIR'] = almacen

  const obra = await montarObra(almacen)
  try {
    const documentoId = await subir(obra, {
      tipo: 'contrato_marco',
      nombre: 'Contrato marco',
      texto: cargarContratoMarco(),
    })
    await procesar(obra, 'contrato_marco_recibido', { documentoId })

    const resultados = await Promise.all(casos.map((caso) => rendir(obra, caso)))
    resultados.forEach(mostrar)
    const aciertos = resultados.filter((r) => r.acierta).length
    console.log(`\nExamen: ${aciertos} de ${resultados.length} casos.`)
    if (aciertos < resultados.length) process.exitCode = 1
  } finally {
    await borrarObra(obra)
    await rm(almacen, { recursive: true, force: true })
    await db.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
