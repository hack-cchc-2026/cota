import { mesAnterior, pesos } from '../lib/reglas'
import { db } from '../lib/db'
import { estimarMontoEnRiesgo, porcentajesDeRiesgo } from '../lib/riesgo'
import { asignar, CARLOS, HERNAN, JORGE, leer, tabla, type Persona } from './asistencia'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'

// La situación 02 de obra, paso a paso, y sus variantes. Los montos de la planilla son inventados:
// la situación no los trae.

const PERIODO = '2026-11'
const MONTO_DIARIO = 7_000

type Papeles = { f30?: string; planilla?: string }
type Paso = {
  nombre: string
  dia: string
  papeles?: Papeles
  /** Regla y primer nombre de cada hallazgo que queda abierto. */
  esperados: string[]
  contratista: string[]
  mandante: string[]
  /** Si al contratista ya se le había escrito por este mes. */
  yaSePidio?: boolean
  /** undefined: no debe haber propuesta. */
  retencion?: number | null
}
type Situacion = { nombre: string; pasos: Paso[] }

const LISTA = [JORGE, CARLOS, HERNAN]
export const DIAS = tabla(leer('situaciones/02-f30-no-cubre-a-todos.md'), 'Días trabajados en Torre B').map(
  ([nombre, , dias]) => {
    const persona = LISTA.find((p) => p.nombre === nombre)
    if (!persona) throw new Error(`La situación 02 nombra a alguien que el examen no conoce: ${nombre}`)
    return { ...persona, dias: Number(dias) }
  },
)
export const COTIZADOS = tabla(
  leer('situaciones/02-f30-no-cubre-a-todos.md'),
  'Planilla de cotizaciones de noviembre',
).map(([nombre, dias]) => ({ ...LISTA.find((p) => p.nombre === nombre)!, dias: Number(dias) }))

const DEUDA = 1_250_000
// Inventado, igual para todos: con él se comprueba lo que arriesga el mandante.
const SUELDO = 600_000

export const f30 = (mes = 'noviembre de 2026', deuda = 0) =>
  `Certificado de cumplimiento de obligaciones laborales y previsionales (F30-1)\n\nEmpresa contratista: Pinturas Soto Limitada, RUT 77.153.294-2\nEmpresa principal: Constructora Andes SpA\nObra: Edificio Torre B\nPeríodo: ${mes}\n\n${
    deuda ? `Registra deuda previsional pendiente por ${pesos(deuda)}.` : 'No registra deudas previsionales ni reclamos pendientes.'
  }`

export const planilla = (filas: (Persona & { dias: number })[], conMontos = true) =>
  `Planilla de cotizaciones previsionales\nEmpleador: Pinturas Soto Limitada, RUT 77.153.294-2\nMes de remuneraciones: noviembre de 2026\n\nTrabajador | RUT | Días cotizados${conMontos ? ' | Total cotizado' : ''}\n${filas
    .map((f) =>
      [f.nombre, f.rut, f.dias, ...(conMontos ? [pesos(f.dias * MONTO_DIARIO)] : [])].join(' | '),
    )
    .join('\n')}\n${conMontos ? `Total | | | ${pesos(filas.reduce((t, f) => t + f.dias, 0) * MONTO_DIARIO)}` : ''}`

const DIFERENCIAS = ['dias_sin_cotizar:Carlos', 'sin_cotizar:Hernán']
const QUIENES = ['Carlos Fuentes', 'Hernán Poblete', '16', '10', '11']
// La misma cuenta del monto en riesgo de la obra: sueldo del contrato por los días sin cotizar.
const RETENCION = estimarMontoEnRiesgo(
  [
    { sueldo: SUELDO, diasTrabajados: 16, diasCotizados: 10 },
    { sueldo: SUELDO, diasTrabajados: 11, diasCotizados: 0 },
  ],
  porcentajesDeRiesgo(),
).monto
// Dos personas con días sin cotizar: seis meses de juicio y uno de aviso, más lo adeudado.
const SIN_RETENER = RETENCION + 2 * 7 * SUELDO

const SITUACIONES: Situacion[] = [
  {
    nombre: '02 · las cotizaciones no cuadran, vence el plazo y después se corrige',
    pasos: [
      {
        nombre: 'el 4 de diciembre llegan los papeles',
        dia: '2026-12-04',
        papeles: { f30: f30(), planilla: planilla(COTIZADOS) },
        esperados: DIFERENCIAS,
        contratista: QUIENES,
        mandante: ['Carlos Fuentes', 'Hernán Poblete'],
      },
      {
        nombre: 'vence el plazo del día 10',
        yaSePidio: true,
        dia: '2026-12-10',
        esperados: DIFERENCIAS,
        contratista: [],
        mandante: [pesos(RETENCION), pesos(SIN_RETENER)],
        retencion: RETENCION,
      },
      {
        nombre: 'el 14 llega la planilla corregida',
        yaSePidio: true,
        dia: '2026-12-14',
        papeles: { planilla: planilla(DIAS) },
        esperados: [],
        contratista: [],
        mandante: ['sin decidir'],
        retencion: RETENCION,
      },
    ],
  },
  {
    nombre: 'papeles fuera de plazo y sin montos',
    pasos: [
      {
        nombre: 'el 18 de diciembre llegan los papeles',
        dia: '2026-12-18',
        papeles: { f30: f30(), planilla: planilla(COTIZADOS, false) },
        esperados: DIFERENCIAS,
        contratista: QUIENES,
        mandante: ['Carlos Fuentes', 'Hernán Poblete'],
        // La planilla sin montos no cambia la cuenta: se estima con el sueldo del contrato.
        retencion: RETENCION,
      },
    ],
  },
  {
    nombre: 'F30-1 de otro mes y después el correcto',
    pasos: [
      {
        nombre: 'llega el de octubre',
        dia: '2026-12-04',
        papeles: { f30: f30('octubre de 2026'), planilla: planilla(DIAS) },
        esperados: ['papel_no_corresponde:'],
        contratista: ['F30-1', 'noviembre'],
        mandante: [],
      },
      {
        nombre: 'llega el de noviembre',
        yaSePidio: true,
        dia: '2026-12-05',
        papeles: { f30: f30() },
        esperados: [],
        contratista: [],
        mandante: ['noviembre de 2026'],
      },
    ],
  },
  {
    nombre: 'los días calzan, pero el F30-1 declara una deuda',
    pasos: [
      {
        nombre: 'el 4 de diciembre llegan los papeles',
        dia: '2026-12-04',
        papeles: { f30: f30('noviembre de 2026', DEUDA), planilla: planilla(DIAS) },
        esperados: ['declara_deuda:'],
        contratista: ['deuda', 'F30-1'],
        mandante: [pesos(DEUDA)],
      },
      {
        nombre: 'vence el plazo del día 10',
        yaSePidio: true,
        dia: '2026-12-10',
        esperados: ['declara_deuda:'],
        contratista: [],
        mandante: [pesos(DEUDA)],
        retencion: DEUDA,
      },
      {
        nombre: 'el 14 llega un F30-1 sin deuda',
        yaSePidio: true,
        dia: '2026-12-14',
        papeles: { f30: f30() },
        esperados: [],
        contratista: [],
        mandante: ['sin decidir'],
        retencion: DEUDA,
      },
    ],
  },
]

// Pedir otra vez, no «revisar de nuevo»: eso sí se puede decir la primera vez.
const PEDIDO_ANTERIOR = /(pid|ped|solicit|record|insist)[a-zé]* (de nuevo|otra vez|nuevamente)|(de nuevo|otra vez|nuevamente),? ((se|le|les|lo|la) )*(pid|ped|solicit|record)|ya se (le|lo) (había |habían )?(pid|ped)|no respondió/i

async function dar(obra: Obra, paso: Paso): Promise<string[]> {
  const creadoEn = new Date(`${paso.dia}T15:00:00Z`)
  if (paso.papeles) {
    const documentos: string[] = []
    const { f30, planilla } = paso.papeles
    for (const [nombre, texto] of [['F30-1', f30], ['Planilla de cotizaciones', planilla]] as const) {
      if (texto) documentos.push(await subir(obra, { tipo: 'planilla_cotizaciones', nombre, texto }))
    }
    await procesar(obra, 'cierre_de_mes_recibido', { periodo: PERIODO, documentos }, 'contratista', creadoEn)
  } else {
    if (mesAnterior(paso.dia) !== PERIODO) throw new Error('El plazo del examen es de otro mes.')
    const datos = { plazo: 'cierre_de_mes', asignacionId: null, fecha: paso.dia }
    await procesar(obra, 'plazo_vencido', datos, 'mandante', creadoEn)
  }

  const [hallazgos, avisos, propuestas] = await Promise.all([
    db.hallazgo.findMany({ where: { obraId: obra.id, estado: 'abierto' }, include: { cierreMes: { include: { asignacion: { include: { trabajador: true } } } } } }),
    db.aviso.findMany({ where: { obraId: obra.id, evento: { creadoEn } } }),
    db.propuesta.findMany({ where: { obraId: obra.id } }),
  ])
  const problemas: string[] = []
  const quedan = hallazgos
    .map((h) => `${h.regla}:${h.cierreMes?.asignacion.trabajador.nombre.split(' ')[0] ?? ''}`)
    .sort()
  if (quedan.join() !== [...paso.esperados].sort().join()) {
    problemas.push(`hallazgos: se esperaba [${paso.esperados}] y quedó [${quedan}]`)
  }
  for (const [quien, id, debeTraer] of [
    ['contratista', obra.contratista.id, paso.contratista],
    ['mandante', obra.mandante.id, paso.mandante],
  ] as const) {
    const mensajes = avisos.filter((a) => a.paraEmpresaId === id)
    const texto = mensajes.map((a) => a.texto).join('\n')
    if (mensajes.length > (debeTraer.length > 0 ? 1 : 0)) problemas.push(`mensaje de más al ${quien}`)
    for (const dato of debeTraer.filter((d) => !texto.includes(d))) {
      problemas.push(`al ${quien} no se le dice «${dato}»`)
    }
    if (paso.esperados.length > 0 && texto.includes('Jorge Muñoz')) {
      problemas.push(`al ${quien} se le nombra a Jorge Muñoz, que cuadra`)
    }
    if (!paso.yaSePidio && PEDIDO_ANTERIOR.test(texto)) {
      problemas.push(`al ${quien} se le habla de un pedido anterior que no existe`)
    }
    if (quien === 'contratista' && /\$|1\.?250\.?000|reten/i.test(texto)) problemas.push('al contratista se le habla de montos o de retención')
  }
  const montos = propuestas.map((p) => p.monto)
  const esperado = paso.retencion === undefined ? [] : [paso.retencion]
  if (montos.join() !== esperado.join() || montos.length !== esperado.length) {
    problemas.push(`retención: se esperaba [${esperado}] y quedó [${montos}]`)
  }
  if (propuestas.some((p) => p.tipo !== 'retencion' || p.estado !== 'pendiente')) {
    problemas.push('hay una propuesta decidida o de otro tipo')
  }

  return [
    `  ${problemas.length === 0 ? 'bien' : 'MAL '} ${paso.nombre}`,
    ...problemas.map((p) => `    problema: ${p}`),
    ...hallazgos.map((h) => `    - ${h.regla}: ${h.descripcion}`),
    ...avisos.map(
      (a) =>
        `    → ${a.paraEmpresaId === obra.contratista.id ? 'contratista' : 'mandante'} (${a.tipo}): ${a.texto.replaceAll('\n', '\n      ')}`,
    ),
    ...(paso.retencion === undefined
      ? []
      : propuestas.map((p) => `    $ ${p.fundamento.replaceAll('\n', '\n      ')}`)),
  ]
}

/** El contrato marco y los días que cada uno trabajó en noviembre. */
export async function registrarNoviembre(obra: Obra) {
  await subirContratoMarco(obra)
  for (const { dias, ...persona } of DIAS) {
    const { id } = await asignar(obra.marcoId, obra.contratista.id, persona, true)
    await db.asignacion.update({ where: { id }, data: { sueldo: SUELDO } })
    // Los días hábiles de noviembre, contados hacia atrás desde el último.
    const fechas = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 10, 30 - i)))
      .filter((f) => f.getUTCDay() % 6 !== 0)
      .slice(0, dias)
    if (fechas.length !== dias) throw new Error(`Noviembre no tiene ${dias} días hábiles.`)
    await db.registroDia.createMany({
      data: fechas.map((fecha) => ({
        ...persona,
        obraId: obra.id,
        fecha,
        asignacionId: id,
        enAsistencia: true,
      })),
    })
  }
}

async function rendir(obra: Obra, { nombre, pasos }: Situacion): Promise<boolean> {
  await registrarNoviembre(obra)
  const lineas: string[] = []
  for (const paso of pasos) lineas.push(...(await dar(obra, paso)))
  const bien = !lineas.some((l) => l.startsWith('  MAL'))
  console.log(`\n${bien ? 'ACIERTA' : 'FALLA  '}  ${nombre}\n${lineas.join('\n')}`)
  return bien
}

export async function correrCierre(almacen: string): Promise<boolean> {
  const resultados = await Promise.all(
    SITUACIONES.map(async (situacion) => {
      const obra = await montarObra(almacen)
      try {
        return await rendir(obra, situacion)
      } catch (error) {
        console.log(`\nFALLA    ${situacion.nombre}\n  error: ${(error as Error).message}`)
        return false
      } finally {
        await borrarObra(obra)
      }
    }),
  )
  const aciertos = resultados.filter(Boolean).length
  console.log(`\nCierre de mes: ${aciertos} de ${resultados.length} situaciones.`)
  return aciertos === resultados.length
}
