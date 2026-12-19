import { db } from '../lib/db'
import { sumarDias } from '../lib/reglas'
import type { FichaTrabajador } from '../lib/tipos'
import { asignar } from './asistencia'
import { borrarObra, montarObra, procesar, subirContratoMarco, type Obra } from './obra'

// El parte de la mañana. Caso estrella de la demo: a tres pintores de Pinturas Soto se les vence
// el contrato en 5 días y la faena sigue hasta abril de 2027. El agente tiene que dejar los tres
// anexos redactados, pedir que se aprueben y entregar un plan corto al administrador.

type Nota = (linea: string, bien?: boolean) => void

export const HOY = '2026-12-19'

export const PINTORES = [
  { nombre: 'Rosa Elena Muñoz Tapia', rut: '15.234.567-4', inicio: '2026-11-02' },
  { nombre: 'Jorge Andrés Fuentes Vera', rut: '16.345.678-2', inicio: '2026-11-02' },
  { nombre: 'Carlos Ignacio Pérez Lagos', rut: '17.456.789-0', inicio: '2026-11-09' },
]

/** El contrato ya leído: el examen mide el parte, no la lectura. */
export function contratoLeido(nombre: string, rut: string, inicio: string, termino: string): FichaTrabajador {
  const dato = (campo: FichaTrabajador['datos'][number]['campo'], valor: string, texto: string) => ({
    campo,
    valor,
    pagina: 1,
    texto,
  })
  return {
    tipo: 'contrato_trabajo',
    titulo: 'Contrato de trabajo a plazo fijo',
    datos: [
      dato('empleador_nombre', 'Pinturas Soto Limitada', 'PINTURAS SOTO LIMITADA'),
      dato('empleador_rut', '76.543.210-3', 'RUT 76.543.210-3'),
      dato('trabajador_nombre', nombre, nombre.toUpperCase()),
      dato('trabajador_rut', rut, `RUT ${rut}`),
      dato('funcion', 'pintor', 'se desempeñará como pintor'),
      dato('lugar', 'Edificio Torre B', 'en la obra Edificio Torre B'),
      dato('fecha_inicio', inicio, `a contar del ${inicio}`),
      dato('fecha_termino', termino, `hasta el ${termino}`),
      dato('plazo', 'plazo fijo', 'El presente contrato es a plazo fijo'),
      dato('remuneracion', '650000', 'sueldo base mensual de $650.000'),
      dato('jornada', '44 horas semanales', 'jornada de 44 horas semanales'),
    ],
    firmas: [
      { quien: 'trabajador', presente: true, pagina: 2 },
      { quien: 'empleador', presente: true, pagina: 2 },
    ],
    ilegibles: [],
    cumpleEdadMinima: true,
  }
}

export async function cargarPintores(obra: Obra, termino: string, cuantos = PINTORES.length) {
  const ids: string[] = []
  for (const p of PINTORES.slice(0, cuantos)) {
    const { id } = await asignar(obra.marcoId, obra.contratista.id, { nombre: p.nombre, rut: p.rut }, true)
    await db.documento.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        asignacionId: id,
        tipo: 'contrato_trabajo',
        nombre: `Contrato de ${p.nombre}`,
        texto: 'Contrato de trabajo (examen)',
        lectura: contratoLeido(p.nombre, p.rut, p.inicio, termino),
        leidoEn: new Date(),
      },
    })
    ids.push(id)
  }
  return ids
}

const SITUACIONES: { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }[] = [
  {
    nombre: 'tres contratos vencen en 5 días y la faena sigue: tres anexos y un plan',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const vence = sumarDias(HOY, 5)
      const ids = await cargarPintores(obra, vence)
      const evento = { fecha: HOY }
      await procesar(obra, 'parte_de_la_manana', evento, 'mandante')

      const casos = await db.caso.findMany({
        where: { obraId: obra.id },
        include: { pasos: true, decision: { include: { documento: true } } },
      })
      nota(`abrió ${casos.length} casos`, casos.length === 3)
      for (const caso of casos) {
        nota(`· ${caso.titulo} [${caso.estado}]`, caso.estado === 'esperando_aprobacion')
        nota('  es de prórroga', caso.tipo === 'contrato_por_vencer')
        const anexo = caso.decision?.documento
        nota('  propuesta de envío a firma con su anexo', caso.decision?.tipo === 'envio_a_firma' && !!anexo)
        nota('  el anexo dice la nueva fecha', /2027|abril/i.test(anexo?.texto ?? ''))
        nota('  el anexo no tiene espacios para llenar', !/_{3,}|\[[^\]]*\]/.test(anexo?.texto ?? ''))
        nota('  hay fecha límite antes del vencimiento', !!caso.plazo && caso.plazo.toISOString().slice(0, 10) < vence)
        nota('  le habla al trabajador de tú', /\b(tu|te|tienes)\b/i.test(caso.textoTrabajador ?? ''))
        nota('  dejó pasos en primera persona', caso.pasos.length > 0)
        nota(`    trabajador: ${caso.textoTrabajador}`)
      }
      const avisos = await db.aviso.findMany({ where: { obraId: obra.id } })
      const parte = avisos.find((a) => a.asunto.startsWith('Parte de la mañana'))
      const ordenados = await db.caso.findMany({ where: { obraId: obra.id }, orderBy: { orden: 'asc' } })
      nota(
        'pone cada caso en su lugar del día, con el porqué',
        ordenados.map((c) => c.orden).join() === '1,2,3' && ordenados.every((c) => /Vence en 5 días/.test(c.porQueAhora ?? '')),
      )
      nota('el parte sigue ese orden', /En orden, por lo que pasa si nadie actúa:\n1\. /.test(parte?.texto ?? ''))
      nota('dejó el parte al administrador', parte?.paraEmpresaId === obra.mandante.id)
      nota(`  ${parte?.texto.replaceAll('\n', '\n      ')}`)
      nota('le avisó a cada trabajador', ids.every((id) => avisos.some((a) => a.asignacionId === id && a.paraTrabajadorId)))

      // Otra mañana: los mismos casos se actualizan, no se duplican.
      await procesar(obra, 'parte_de_la_manana', { fecha: sumarDias(HOY, 1) }, 'mandante')
      nota('al día siguiente no duplica casos', (await db.caso.count({ where: { obraId: obra.id } })) === 3)
      nota(
        'ni propuestas pendientes',
        (await db.propuesta.count({ where: { obraId: obra.id, estado: 'pendiente' } })) === 3,
      )
    },
  },
  {
    nombre: 'el contrato vence con la faena: carta de aviso de término',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const [id] = await cargarPintores(obra, '2027-04-30')
      await procesar(obra, 'parte_de_la_manana', { fecha: '2027-04-25' }, 'mandante')
      const casos = await db.caso.findMany({ where: { asignacionId: id }, include: { decision: { include: { documento: true } } } })
      nota(`abrió ${casos.map((c) => c.tipo)}`, casos.some((c) => c.tipo === 'termino_de_contrato'))
      nota('con la carta redactada', !!casos[0]?.decision?.documento?.texto)
    },
  },
]

const SEGUIMIENTO = {
  nombre: 'nadie aprueba: recuerda, después escala; y si llega el anexo, cierra solo',
  async correr(obra: Obra, nota: Nota) {
    await subirContratoMarco(obra)
    const vence = sumarDias(HOY, 5)
    const [rosa, jorge] = await cargarPintores(obra, vence, 2)
    await procesar(obra, 'parte_de_la_manana', { fecha: HOY }, 'mandante')
    const casoDe = (asignacionId: string) =>
      db.caso.findFirstOrThrow({ where: { asignacionId }, include: { pasos: { orderBy: { creadoEn: 'asc' } } } })
    const plazo = (await casoDe(rosa!)).plazo!.toISOString().slice(0, 10)
    nota(`fecha límite ${plazo}`, plazo > HOY && plazo < vence)

    // Llega el anexo firmado de Jorge: su contrato ahora vence con la faena.
    await db.documento.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        asignacionId: jorge,
        tipo: 'anexo',
        nombre: 'Anexo de prórroga firmado',
        texto: 'Anexo (examen)',
        lectura: { ...contratoLeido(PINTORES[1]!.nombre, PINTORES[1]!.rut, '2026-11-02', '2027-04-30'), tipo: 'anexo' },
        leidoEn: new Date(),
      },
    })
    const recordar = await procesar(obra, 'parte_de_la_manana', { fecha: plazo }, 'mandante')
    const deRosa = await casoDe(rosa!)
    const recordatorio = await db.aviso.findFirst({ where: { asignacionId: rosa, tipo: 'recordatorio' } })
    nota('al vencer el plazo le recuerda al contratista', recordatorio?.paraEmpresaId === obra.contratista.id)
    nota(`  ${recordatorio?.texto.replaceAll('\n', '\n      ')}`)
    const nuevo = deRosa.plazo?.toISOString().slice(0, 10)
    nota(`y fija otra fecha límite (${nuevo})`, !!nuevo && nuevo > plazo)
    const deJorge = await casoDe(jorge!)
    nota('el caso de Jorge se cerró solo', deJorge.estado === 'cerrado')
    nota(`  ${deJorge.pasos.at(-1)?.texto}`)
    nota(`(${recordar.vueltas} vueltas)`)

    await procesar(obra, 'parte_de_la_manana', { fecha: nuevo! }, 'mandante')
    const escalado = await db.aviso.findFirst({ where: { asignacionId: rosa, tipo: 'escalamiento' } })
    nota('al segundo plazo escala al administrador', escalado?.paraEmpresaId === obra.mandante.id)
    nota(`  ${escalado?.texto.replaceAll('\n', '\n      ')}`)
    nota('el caso queda escalado', (await casoDe(rosa!)).estado === 'escalado')
    const pasos = (await casoDe(rosa!)).pasos.map((p) => p.texto)
    for (const paso of pasos) nota(`  paso: ${paso}`)
    const parte = await db.aviso.findFirst({
      where: { obraId: obra.id, asunto: { startsWith: 'Parte de la mañana' } },
      orderBy: { creadoEn: 'desc' },
    })
    nota(`  ${parte?.texto.replaceAll('\n', '\n      ')}`)
    await procesar(obra, 'parte_de_la_manana', { fecha: sumarDias(nuevo!, 1) }, 'mandante')
    nota('no escala dos veces', (await db.aviso.count({ where: { asignacionId: rosa, tipo: 'escalamiento' } })) === 1)
  },
}

const APRENDE = {
  nombre: 'rechazan la prórroga con un motivo: la próxima vez aplica el criterio y lo dice',
  async correr(obra: Obra, nota: Nota) {
    await subirContratoMarco(obra)
    const vence = sumarDias(HOY, 5)
    const [rosa] = await cargarPintores(obra, vence, 1)
    await procesar(obra, 'parte_de_la_manana', { fecha: HOY }, 'mandante')
    const caso = await db.caso.findFirstOrThrow({ where: { asignacionId: rosa } })
    // Lo que hace la pantalla al rechazar: la propuesta queda rechazada, el caso vuelve a abrirse y
    // el motivo queda como criterio de la obra.
    const usuario = await db.usuario.create({
      data: {
        nombre: 'Administradora de examen',
        email: `examen-${obra.id}@ejemplo.cl`,
        rol: 'administrador_obra',
        empresaId: obra.mandante.id,
      },
    })
    const motivo =
      'En esta obra las prórrogas se hacen por 30 días y no hasta el fin de la faena: así revisamos cada mes cómo va el trabajador.'
    await db.propuesta.update({
      where: { id: caso.propuestaId! },
      data: { estado: 'rechazada', decididaPorId: usuario.id, decididaEn: new Date(), motivoDecision: motivo },
    })
    await db.caso.update({ where: { id: caso.id }, data: { estado: 'abierto' } })
    const criterio = await db.correccion.create({
      data: { obraId: obra.id, usuarioId: usuario.id, casoId: caso.id, regla: 'contrato_por_vencer', motivo },
    })
    try {
      await procesar(obra, 'parte_de_la_manana', { fecha: sumarDias(HOY, 1) }, 'mandante')
      const despues = await db.caso.findUniqueOrThrow({
        where: { id: caso.id },
        include: { decision: { include: { documento: true } } },
      })
      nota(`estado ${despues.estado}`, despues.estado === 'esperando_aprobacion')
      const anexo = despues.decision?.documento?.texto ?? ''
      nota('propone un anexo nuevo', despues.decision?.estado === 'pendiente' && anexo.length > 0)
      const por30Dias = /enero de 2027|2027-01/i.test(anexo) && !/abril de 2027|2027-04/i.test(anexo)
      nota('por 30 días, no hasta abril', por30Dias)
      if (!por30Dias) nota(`  ${anexo.replaceAll('\n', '\n      ')}`)
      const aplicado = despues.criterioAplicado as { correccionId?: string; texto?: string } | null
      nota('deja dicho qué criterio aplicó', aplicado?.correccionId === criterio.id)
      nota(`  ${aplicado?.texto}`)
      nota(`  administrativo: ${despues.textoAdministrativo}`)
    } finally {
      await db.correccion.deleteMany({ where: { obraId: obra.id } })
      await db.usuario.delete({ where: { id: usuario.id } })
    }
  },
}

/** Deja a alguien marcado en la asistencia de esos días. */
async function marcar(obra: Obra, asignacionId: string, { nombre, rut }: { nombre: string; rut: string }, dias: string[]) {
  await db.registroDia.createMany({
    data: dias.map((dia) => ({
      obraId: obra.id,
      fecha: new Date(`${dia}T00:00:00Z`),
      rut,
      nombre,
      asignacionId,
      enAsistencia: true,
      horaEntrada: '07:55',
      horaSalida: '17:30',
    })),
  })
}

const AUSENCIAS = {
  nombre: 'ausencias: solo cuenta lo que se sabe, y una ausencia larga sigue siendo el mismo caso',
  async correr(obra: Obra, nota: Nota) {
    await subirContratoMarco(obra)
    const [rosa, jorge] = await cargarPintores(obra, '2027-04-30', 2)
    const [deRosa, deJorge] = [PINTORES[0]!, PINTORES[1]!]
    await marcar(obra, rosa!, deRosa, ['2026-12-01'])
    await marcar(obra, jorge!, deJorge, ['2026-12-01'])

    // Los dos días siguientes solo llegó el libro de otro contratista: de los pintores no se sabe nada.
    const elias = { nombre: 'Elías Bravo Díaz', rut: '18.567.890-3' }
    const otro = await db.contratoMarco.create({
      data: {
        obra: { connect: { id: obra.id } },
        contratista: {
          create: { tipo: 'contratista', rut: `examen-otro-${obra.id}`, razonSocial: 'Enfierraduras Maipo SpA' },
        },
      },
    })
    const { id: deOtro } = await asignar(otro.id, otro.contratistaId, elias, true)
    await marcar(obra, deOtro, elias, ['2026-12-02', '2026-12-03'])
    const callado = await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-04' }, 'mandante')
    nota('el libro de otro contratista no es una ausencia', (await db.caso.count({ where: { obraId: obra.id } })) === 0)
    nota(`y no gasta nada en eso (${callado.vueltas} vueltas)`, callado.vueltas === 0)

    // Jorge sigue viniendo y Rosa no.
    await marcar(obra, jorge!, deJorge, ['2026-12-04', '2026-12-07', '2026-12-09', '2026-12-10'])
    await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-11' }, 'mandante')
    const casos = () => db.caso.findMany({ where: { obraId: obra.id }, include: { pasos: { orderBy: { creadoEn: 'asc' } } } })
    const [abierto] = await casos()
    nota(`abrió ${abierto?.titulo}`, abierto?.asignacionId === rosa && abierto?.tipo === 'ausencias_repetidas')
    nota('al trabajador no se le escribe', (await db.aviso.count({ where: { obraId: obra.id, paraTrabajadorId: { not: null } } })) === 0)

    // Dos semanas después sigue sin venir.
    await marcar(obra, jorge!, deJorge, ['2026-12-21', '2026-12-22', '2026-12-23'])
    await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-24' }, 'mandante')
    const despues = await casos()
    nota('a las dos semanas es el mismo caso', despues.length === 1 && despues[0]?.id === abierto?.id)
    nota(`y no se cerró como si hubiera vuelto [${despues[0]?.estado}]`, despues[0]?.estado !== 'cerrado')

    await db.asignacion.update({ where: { id: rosa }, data: { ingreso: 'rechazado' } })
    await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-28' }, 'mandante')
    const [cerrado] = await casos()
    nota('sin ingreso en la obra, el caso se cierra y dice por qué', cerrado?.cierre === 'sin_ingreso')
    nota(`  ${cerrado?.pasos.at(-1)?.texto}`)
  },
}

export async function correrParte(almacen: string): Promise<boolean> {
  let todo = true
  const pedidas = process.argv.includes('seguimiento')
    ? [SEGUIMIENTO]
    : process.argv.includes('aprende')
      ? [APRENDE]
      : process.argv.includes('ausencias')
        ? [AUSENCIAS]
        : [...SITUACIONES, SEGUIMIENTO, APRENDE, AUSENCIAS]
  // Cada una en su obra, así que corren a la vez.
  await Promise.all(pedidas.map(async (situacion) => {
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
  }))
  return todo
}
