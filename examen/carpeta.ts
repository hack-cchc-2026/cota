import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { formatearRut } from '../lib/reglas'
import { ClasificacionDeArchivo, ResultadoDeCarpeta } from '../lib/tipos'
import { borrarObra, montarObra, subirContratoMarco, type Obra } from './obra'

// La carpeta completa de la demo: 42 archivos de diez pintores, mezclados y con nombres que no
// dicen nada. Nueve están en la lista del contratista; la décima no. A Cristóbal le falta el
// reglamento interno, el examen de altura de Bastián está vencido y sobra una cotización.

type Nota = (linea: string, bien?: boolean) => void

const CARPETA = path.join(process.cwd(), 'docs', 'demo', 'carpeta-pinturas-soto')

const NOMINA = [
  ['Patricio Andrés Gallardo Soto', '14.872.563-2'],
  ['Marcela Ivonne Tapia Rojas', '15.903.417-8'],
  ['Cristóbal Ignacio Henríquez Mora', '16.250.894-6'],
  ['Yessenia Paola Cárcamo Vidal', '16.781.342-9'],
  ['Bastián Alonso Sepúlveda Cid', '17.304.958-7'],
  ['Gladys del Carmen Urrutia Pávez', '17.862.031-2'],
  ['Franco Emilio Barrientos Lillo', '18.439.276-3'],
  ['Nicole Andrea Saavedra Bustos', '18.990.145-3'],
  ['Williams Antonio Catalán Jara', '19.327.608-3'],
] as const

async function subirCarpeta(obra: Obra, usuarioId: string) {
  const carpeta = await db.carpeta.create({
    data: { obraId: obra.id, contratoMarcoId: obra.marcoId, subidaPorId: usuarioId },
  })
  const archivos = (await readdir(CARPETA)).filter((f) => f.endsWith('.txt')).sort()
  for (const nombre of archivos) {
    const { id } = await db.documento.create({
      data: { obraId: obra.id, contratoMarcoId: obra.marcoId, carpetaId: carpeta.id, tipo: 'otro', nombre, mime: 'text/plain' },
    })
    await writeFile(path.join(obra.almacen, `${id}.txt`), await readFile(path.join(CARPETA, nombre)))
    await db.documento.update({ where: { id }, data: { ruta: `${id}.txt` } })
  }
  return { carpetaId: carpeta.id, archivos: archivos.length }
}

async function ordenar(obra: Obra, carpetaId: string) {
  const fila = await db.evento.create({
    data: {
      estado: 'en_proceso',
      tipo: 'carpeta_recibida',
      obraId: obra.id,
      porCuentaDeRol: 'contratista',
      porCuentaDeEmpresaId: obra.contratista.id,
      datos: { contratoMarcoId: obra.marcoId, carpetaId },
    },
  })
  const resultado = await procesarEvento(eventoDesdeFila(fila))
  if (resultado.estado === 'fallido') throw new Error(resultado.error ?? 'falló')
  return resultado
}

async function correr(obra: Obra, nota: Nota, usuarioId: string) {
  await subirContratoMarco(obra)
  const asignaciones = new Map<string, string>()
  for (const [nombre, rut] of NOMINA) {
    const { id } = await db.asignacion.create({
      data: {
        contratoMarco: { connect: { id: obra.marcoId } },
        trabajador: {
          create: { nombre, rut: formatearRut(rut)!, contratistaId: obra.contratista.id, enlace: `examen-${obra.id}-${rut}` },
        },
      },
    })
    asignaciones.set(nombre, id)
  }
  const { carpetaId, archivos } = await subirCarpeta(obra, usuarioId)
  const inicio = Date.now()
  await ordenar(obra, carpetaId)
  nota(`ordenó ${archivos} archivos en ${Math.round((Date.now() - inicio) / 1000)} s`)

  const carpeta = await db.carpeta.findUniqueOrThrow({ where: { id: carpetaId }, include: { documentos: true } })
  nota('la carpeta queda ordenada', carpeta.estado === 'ordenada')
  const resultado = ResultadoDeCarpeta.parse(carpeta.resultado)
  const de = (nombre: string) => resultado.trabajadores.find((t) => t.nombre.startsWith(nombre))

  nota('reconoce a las diez personas', resultado.trabajadores.length === 10)
  const camila = de('Camila')
  nota('Camila no está en la lista: la propone, no la crea', Boolean(camila?.esNuevo) && camila?.asignacionId === null)
  nota('y no le pone sus archivos a nadie', carpeta.documentos.filter((d) => ClasificacionDeArchivo.safeParse(d.clasificacion).data?.trabajadorNuevo).every((d) => d.asignacionId === null))
  nota('a Cristóbal le falta el reglamento interno', JSON.stringify(de('Cristóbal')?.faltan) === '["reglamento_interno"]')
  nota('el examen de altura de Bastián está vencido', de('Bastián')?.vencidos.some((v) => v.papel === 'examen_altura' && v.hasta === '2026-11-30') ?? false)
  nota('el de Patricio no', de('Patricio')?.vencidos.length === 0)
  nota('la cotización no es de nadie', resultado.sinAsignar.length === 1)

  const marcela = asignaciones.get('Marcela Ivonne Tapia Rojas')!
  const suyos = carpeta.documentos.filter((d) => d.asignacionId === marcela)
  nota('arma el legajo de Marcela: contrato y tres papeles', suyos.length === 4 && suyos.some((d) => d.tipo === 'contrato_trabajo') && suyos.filter((d) => d.tipo === 'papel_legajo').length === 3)

  const conCita = carpeta.documentos.every((d) => {
    const c = ClasificacionDeArchivo.safeParse(d.clasificacion).data
    if (!c) return false
    if (!c.asignacionId && !c.trabajadorNuevo) return true
    return Boolean(c.cita && formatearRut(c.cita.texto.replace(/[^\dkK.\-]/g, '')) )
  })
  nota('cada archivo asignado trae la cita de donde leyó el RUT', conCita)

  const conVeredicto = resultado.trabajadores.filter((t) => !t.esNuevo && t.veredicto)
  nota('los nueve de la lista tienen veredicto contra el contrato marco', conVeredicto.length === 9)
  nota('Cristóbal y Bastián no quedan listos', !de('Cristóbal')?.listoParaIngresar && !de('Bastián')?.listoParaIngresar)
  const listos = resultado.trabajadores.filter((t) => t.listoParaIngresar).length
  nota(`${listos} quedan listos para proponer su ingreso (se esperan 7)`, listos === 7)
  nota('nunca aprueba un ingreso', (await db.asignacion.count({ where: { contratoMarcoId: obra.marcoId, ingreso: 'aprobado' } })) === 0)
  nota('le cuenta al contratista', (await db.aviso.count({ where: { clave: `carpeta:${carpetaId}`, paraEmpresaId: obra.contratista.id } })) === 1)

  nota(`  ${resultado.resumen}`)
  for (const t of resultado.trabajadores) nota(`  ${t.nombre}: ${t.resumen}`)
  for (const s of resultado.sinAsignar) nota(`  Sin asignar: ${s.motivo}`)

  // Una persona mueve un archivo; un reintento del evento no lo devuelve ni revisa dos veces.
  const movido = suyos.find((d) => d.tipo === 'papel_legajo')!
  await db.documento.update({ where: { id: movido.id }, data: { asignacionId: null } })
  const eventos = await db.evento.count({ where: { obraId: obra.id } })
  await ordenar(obra, carpetaId)
  nota('un reintento respeta lo que corrigió una persona', (await db.documento.findUniqueOrThrow({ where: { id: movido.id } })).asignacionId === null)
  nota('y no repite las revisiones', (await db.evento.count({ where: { obraId: obra.id } })) === eventos + 1)
}

export async function correrCarpeta(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  let todo = true
  const lineas: string[] = []
  const nota: Nota = (linea, bien) => {
    if (bien === false) todo = false
    lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
  }
  const usuario = await db.usuario.create({
    data: { nombre: 'Luis Soto', email: `examen-carpeta-${obra.id}@ejemplo.cl`, rol: 'contratista', empresaId: obra.contratista.id },
  })
  try {
    await correr(obra, nota, usuario.id)
  } catch (error) {
    todo = false
    lineas.push(` ✗ falló: ${error instanceof Error ? error.message || error.stack : String(error)}`)
  } finally {
    console.log(`\nla carpeta completa: 42 archivos mezclados de diez pintores\n${lineas.join('\n')}`)
    // La carpeta apunta a quien la subió, y quien la subió a la empresa: se sueltan en ese orden.
    await db.documento.updateMany({ where: { obraId: obra.id }, data: { carpetaId: null } })
    await db.carpeta.deleteMany({ where: { obraId: obra.id } })
    await db.usuario.delete({ where: { id: usuario.id } })
    await borrarObra(obra)
  }
  return todo
}
