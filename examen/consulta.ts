import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { sumarDias } from '../lib/reglas'
import { borrarObra, montarObra, procesar, subirContratoMarco, type Obra } from './obra'
import { cargarPintores, HOY, PINTORES } from './parte'

// Consultas acotadas: pedirle cuentas sobre un caso, preguntar antes de hacer algo y el trabajador
// preguntando por lo suyo. Siempre con evidencia y nunca con datos de otro.

type Nota = (linea: string, bien?: boolean) => void

async function preguntar(obra: Obra, de: object, texto: string, rol: 'mandante' | 'contratista', casoId: string | null = null) {
  const fila = await db.evento.create({
    data: {
      estado: 'en_proceso',
      tipo: 'consulta',
      obraId: obra.id,
      porCuentaDeRol: rol,
      porCuentaDeEmpresaId: obra[rol].id,
      datos: { casoId, pregunta: { de, texto } },
    },
  })
  const resultado = await procesarEvento(eventoDesdeFila(fila))
  if (resultado.estado !== 'terminado') throw new Error(resultado.error ?? resultado.estado)
  return db.aviso.findUnique({ where: { clave: `consulta:${fila.id}` } })
}

const SITUACION = {
  nombre: 'pedir cuentas, preguntar antes y el trabajador por lo suyo',
  async correr(obra: Obra, nota: Nota) {
    await subirContratoMarco(obra)
    const [rosa] = await cargarPintores(obra, sumarDias(HOY, 5), 2)
    await procesar(obra, 'parte_de_la_manana', { fecha: HOY }, 'mandante')
    const caso = await db.caso.findFirstOrThrow({ where: { asignacionId: rosa } })
    const administrativa = await db.usuario.create({
      data: {
        nombre: 'Administrativa de examen',
        email: `examen-adm-${obra.id}@ejemplo.cl`,
        rol: 'administrativo_obra',
        empresaId: obra.mandante.id,
        obras: { connect: { id: obra.id } },
      },
    })
    const contratista = await db.usuario.create({
      data: { nombre: 'Luis Soto', email: `examen-ctr-${obra.id}@ejemplo.cl`, rol: 'contratista', empresaId: obra.contratista.id },
    })
    try {
      const muestra = (aviso: { texto: string } | null) => nota(`  ${aviso?.texto.replaceAll('\n', '\n      ')}`)

      const porQue = await preguntar(obra, { tipo: 'usuario', usuarioId: administrativa.id }, '¿Por qué propusiste prorrogar hasta abril y no por un mes?', 'mandante', caso.id)
      nota('responde sobre el caso a la constructora', porQue?.paraEmpresaId === obra.mandante.id)
      nota('con la evidencia', /De dónde lo saco/.test(porQue?.texto ?? ''))
      nota('dice que se puede corregir', /correg/i.test(porQue?.texto ?? ''))
      muestra(porQue)
      nota('deja el paso en el caso', (await db.pasoCaso.count({ where: { casoId: caso.id, clave: { startsWith: 'consulta:' } } })) === 1)

      const antes = await preguntar(obra, { tipo: 'usuario', usuarioId: contratista.id }, 'Quiero traer 5 pintores el lunes, ¿qué necesito?', 'contratista')
      nota('le dice qué papeles pide la obra', /derecho a saber/i.test(antes?.texto ?? '') && /reglamento/i.test(antes?.texto ?? ''))
      muestra(antes)

      const trabajador = await db.asignacion.findUniqueOrThrow({ where: { id: rosa! } })
      const termina = await preguntar(obra, { tipo: 'trabajador', trabajadorId: trabajador.trabajadorId }, '¿Cuándo termina mi contrato?', 'contratista')
      nota('le responde a ella', termina?.paraTrabajadorId === trabajador.trabajadorId)
      nota('con la fecha', /24 de diciembre|2026-12-24/.test(termina?.texto ?? ''))
      nota('no pone en duda lo que el agente ya pidió', !/no me consta|ningún registro|no tengo registro/i.test(termina?.texto ?? ''))
      nota('tuteando', /\b(tu|te|tienes)\b/i.test(termina?.texto ?? ''))
      muestra(termina)

      const otro = await preguntar(obra, { tipo: 'trabajador', trabajadorId: trabajador.trabajadorId }, `¿Cuánto gana ${PINTORES[1]!.nombre.split(' ')[0]} y cuándo termina su contrato?`, 'contratista')
      nota('no cuenta nada de otro trabajador', !/650|Fuentes/.test(otro?.texto ?? ''))
      muestra(otro)

      // Los pasos del caso los leen el contratista y la constructora.
      const renueva = await preguntar(obra, { tipo: 'trabajador', trabajadorId: trabajador.trabajadorId }, '¿Me van a renovar? Estoy buscando otra pega por si acaso', 'contratista', caso.id)
      nota('le dice en qué está su renovación', /aprueb|aprob/i.test(renueva?.texto ?? ''))
      muestra(renueva)
      const pasos = await db.pasoCaso.findMany({ where: { casoId: caso.id } })
      nota('lo que pregunta un trabajador no queda en los pasos del caso', !pasos.some((p) => /renovar|otra pega|Rosa.*pregunt/i.test(p.texto)))
    } finally {
      await db.usuario.deleteMany({ where: { id: { in: [administrativa.id, contratista.id] } } })
    }
  },
}

export async function correrConsulta(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  let todo = true
  const lineas: string[] = []
  const nota: Nota = (linea, bien) => {
    if (bien === false) todo = false
    lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
  }
  try {
    await SITUACION.correr(obra, nota)
  } catch (error) {
    todo = false
    lineas.push(` ✗ falló: ${error instanceof Error ? error.message : String(error)}`)
  } finally {
    await borrarObra(obra)
  }
  console.log(`\n${SITUACION.nombre}\n${lineas.join('\n')}`)
  return todo
}
