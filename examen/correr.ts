import 'dotenv/config'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { db } from '../lib/db'
import { correrAsistencia } from './asistencia'
import { correrAusencias } from './ausencias'
import { correrCierre } from './cierre'
import { cargarCasos, cargarPropuestos, type Caso } from './casos'
import { correrMarcoYReloj } from './marco'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'
import { correrCarpeta } from './carpeta'
import { correrCiclo } from './ciclo'
import { correrConsulta } from './consulta'
import { correrDesvinculacion } from './desvinculacion'
import { correrIngreso } from './ingreso'
import { correrIniciativas } from './iniciativas'
import { correrLiberar } from './liberar'
import { correrMediar } from './mediar'
import { correrMensaje } from './mensaje'
import { correrParte } from './parte'
import { correrPlazos } from './plazos'

// Corre los casos con el agente de verdad, sobre una obra que se crea y se borra aquí mismo.
// Uso: pnpm examen, pnpm examen 05 08 para correr solo esos casos, pnpm examen asistencia para las
// situaciones del control diario, pnpm examen cierre para las del cierre de mes o pnpm examen plazos
// para cuando el contratista no responde. Con pnpm examen propuestos corren los casos que todavía no
// cuentan para el puntaje.
//
// Por defecto corre con un modelo de mentira, que no llama a la API: lo que necesita el modelo falla
// sin gastar. Para usar el de verdad, de a una prueba: pnpm examen --modelo-real 05, o
// pnpm examen --modelo-real parte. Lo que lee el modelo de verdad queda en examen/lecturas/ y las
// pasadas siguientes lo usan sin llamarlo.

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
  // Lo que el agente guardó o escribió no puede traer datos que no necesita.
  const guardado = JSON.stringify([
    await db.documento.findMany({ where: { asignacionId: id } }),
    await db.hallazgo.findMany({ where: { asignacionId: id } }),
    await db.aviso.findMany({ where: { obraId: obra.id } }),
    await db.bitacora.findMany({ where: { obraId: obra.id } }),
  ])
  const filtrado = guardado.match(/pasaporte|provisorio|venezolan|chilen[ao]|extranjer|\d+ años|14 de marzo|2010-03-14/i)
  if (filtrado) error ??= `se guardó o se escribió «${filtrado[0]}»`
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

async function correrPropuestos(almacen: string): Promise<boolean> {
  const { propuestos, conElPapel } = cargarPropuestos()
  // Son las mismas personas: cada grupo va en su obra.
  const resultados = await Promise.all([propuestos, conElPapel].map((c) => correrCasos(c, almacen)))
  return resultados.every(Boolean)
}

async function main() {
  const real = process.argv.includes('--modelo-real')
  const pedidos = process.argv.slice(2).filter((pedido) => pedido !== '--modelo-real')
  const variosCasos = pedidos.filter((pedido) => /^\d+$/.test(pedido)).length > 1
  if (real && (pedidos.length === 0 || pedidos[0] === 'propuestos' || variosCasos)) {
    throw new Error('Con --modelo-real se corre una sola prueba: un caso (05) o un nombre (parte).')
  }
  // Las lecturas quedan grabadas: después de una pasada real, el examen las usa sin llamar al modelo.
  process.env['LECTURAS_GRABADAS'] ??= path.join(process.cwd(), 'examen', 'lecturas')
  if (!real) {
    process.env['MODELO_DE_MENTIRA'] = '1'
    console.log('Modelo de mentira: no se llama a la API. Lo que necesita el modelo va a fallar.')
  }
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
            : pedidos[0] === 'marco'
              ? await correrMarcoYReloj(almacen)
              : pedidos[0] === 'consulta'
              ? await correrConsulta(almacen)
              : pedidos[0] === 'desvinculacion'
              ? await correrDesvinculacion(almacen)
              : pedidos[0] === 'ciclo'
              ? await correrCiclo(almacen)
              : pedidos[0] === 'carpeta'
              ? await correrCarpeta(almacen)
              : pedidos[0] === 'liberar'
              ? await correrLiberar(almacen)
              : pedidos[0] === 'mediar'
              ? await correrMediar(almacen)
              : pedidos[0] === 'mensaje'
              ? await correrMensaje(almacen)
              : pedidos[0] === 'ingreso'
              ? await correrIngreso(almacen)
              : pedidos[0] === 'ausencias'
              ? await correrAusencias(almacen)
              : pedidos[0] === 'iniciativas'
              ? await correrIniciativas(almacen)
              : pedidos[0] === 'parte'
              ? await correrParte(almacen)
              : pedidos[0] === 'propuestos'
              ? await correrPropuestos(almacen)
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
