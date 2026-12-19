import { readFileSync } from 'node:fs'
import path from 'node:path'
import { comoFecha } from '../agente/dia'
import { contieneFrase } from '../lib/reglas'
import { db } from '../lib/db'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'

// Las situaciones del control diario que escribió obra, más una con dos contratistas en la misma
// hoja. Aquí no hay veredicto: se revisa qué encuentra el agente, a quién le avisa y qué no dice.

export type Persona = { nombre: string; rut: string }
type Declarada = Persona & { faena: string }
type Situacion = {
  nombre: string
  fecha: string
  hoja: string
  habilitados: Persona[]
  /** Gente de otro contratista de la misma obra, con el ingreso sin aprobar. */
  deOtro?: Persona[]
  ficha: Declarada[]
  /** Regla y persona de cada hallazgo que tiene que quedar abierto. */
  esperados: string[]
  /** Nombres y horas que tiene que traer cada mensaje; vacío si no debe salir ninguno. */
  alContratista: string[]
  alMandante: string[]
  /** Nombres que no pueden aparecer en ningún mensaje al contratista. */
  callar: string[]
}

export const leer = (archivo: string) =>
  readFileSync(path.join(process.cwd(), 'contenido', 'obra', archivo), 'utf8').replaceAll('\r\n', '\n')

/** Las filas de la primera tabla después de un texto, sin el encabezado. */
export function tabla(texto: string, despuesDe: string): string[][] {
  const desde = texto.indexOf(despuesDe)
  if (desde < 0) throw new Error(`No se encuentra «${despuesDe}».`)
  const lineas = texto.slice(desde).split('\n')
  const inicio = lineas.findIndex((l) => l.startsWith('|'))
  const filas = lineas.slice(inicio)
  const fin = filas.findIndex((l) => !l.startsWith('|'))
  return filas
    .slice(2, fin < 0 ? undefined : fin)
    .map((l) => l.split('|').slice(1, -1).map((celda) => celda.trim()))
}

export const CARLOS = { nombre: 'Carlos Fuentes Araya', rut: '15.326.748-0' }
export const JORGE = { nombre: 'Jorge Muñoz Sepúlveda', rut: '11.238.745-5' }
export const HERNAN = { nombre: 'Hernán Poblete Garrido', rut: '13.765.482-2' }
const PABLO = { nombre: 'Pablo Henríquez Tapia', rut: '17.893.254-3' }
const ROSA = { nombre: 'Rosa Cárdenas Vidal', rut: '16.542.873-0' }
const ELIAS = { nombre: 'Elías Bravo Tapia', rut: '11.111.111-1' }

function situaciones(): Situacion[] {
  const noHabilitado = leer('situaciones/01-asistencia-con-no-habilitado.md')
  const marcas = tabla(noHabilitado, 'Asistencia del día (entradas)')
  const hoja = leer('asistencia-ejemplo.md')
  const ficha = leer('ficha-diaria-ejemplo.md')
  return [
    {
      nombre: '01 · marca alguien que no está habilitado',
      fecha: '2026-12-15',
      hoja: `Control de acceso · Edificio Torre B\nMartes 15 de diciembre de 2026\n\nHora de entrada | Nombre | RUT\n${marcas
        .map((fila) => fila.join(' | '))
        .join('\n')}`,
      habilitados: [CARLOS, JORGE, HERNAN],
      ficha: [
        { ...CARLOS, faena: 'pintura interior, piso 6' },
        { ...JORGE, faena: 'pintura interior, piso 6' },
        { ...HERNAN, faena: 'empaste, piso 7' },
      ],
      esperados: ['no_habilitado:Pedro Salas Mena'],
      alContratista: ['Pedro Salas', '8:05'],
      alMandante: ['Pedro Salas', '8:05'],
      callar: ['Carlos Fuentes', 'Jorge Muñoz', 'Hernán Poblete'],
    },
    {
      nombre: 'hoja y ficha de ejemplo: día cuadrado',
      fecha: '2026-12-16',
      hoja: hoja.split('## Qué debería salir')[0]!.replace(/^>.*\n/gm, ''),
      habilitados: [CARLOS, JORGE, HERNAN, PABLO, ROSA],
      ficha: tabla(ficha, '## Quién vino').map(([nombre, rut, faena]) => ({
        nombre: nombre!,
        rut: rut!,
        faena: faena!,
      })),
      esperados: [],
      alContratista: [],
      alMandante: [],
      callar: [],
    },
    {
      nombre: 'dos contratistas en la misma hoja',
      fecha: '2026-12-15',
      hoja: `Control de acceso · Edificio Torre B\nMartes 15 de diciembre de 2026\n\nNombre | RUT | Entrada | Salida\n${CARLOS.nombre} | ${CARLOS.rut} | 7:50 | 17:33\n${HERNAN.nombre} | ${HERNAN.rut} | 7:55 | 19:10\n${ELIAS.nombre} | ${ELIAS.rut} | 8:01 | 17:30\nTomás Leiva Cruz | 22.222.222-2 | 8:10 | 17:30`,
      habilitados: [CARLOS, JORGE, HERNAN],
      deOtro: [ELIAS],
      ficha: [
        { ...CARLOS, faena: 'instalación de cerámica en baños' },
        { ...HERNAN, faena: 'empaste' },
        { ...JORGE, faena: 'pintura de cielos' },
      ],
      esperados: [
        'fuera_de_horario:Hernán Poblete Garrido',
        'solo_en_ficha:Jorge Muñoz Sepúlveda',
        'otra_faena:Carlos Fuentes Araya',
      ],
      alContratista: ['Jorge Muñoz', 'Carlos Fuentes'],
      alMandante: ['Hernán Poblete', '19:10'],
      callar: ['Elías Bravo', 'Tomás Leiva'],
    },
  ]
}

export async function asignar(contratoMarcoId: string, contratistaId: string, persona: Persona, aprobado: boolean) {
  return db.asignacion.create({
    data: {
      contratoMarco: { connect: { id: contratoMarcoId } },
      trabajador: {
        create: { ...persona, contratistaId, enlace: `examen-${contratoMarcoId}-${persona.rut}` },
      },
      veredicto: aprobado ? 'apto' : null,
      ingreso: aprobado ? 'aprobado' : 'pendiente',
    },
  })
}

async function rendir(obra: Obra, situacion: Situacion): Promise<string[]> {
  const { fecha, habilitados, deOtro = [], ficha, esperados, alContratista, alMandante, callar } = situacion
  await subirContratoMarco(obra)
  const ids = new Map<string, string>()
  for (const persona of habilitados) {
    ids.set(persona.rut, (await asignar(obra.marcoId, obra.contratista.id, persona, true)).id)
  }
  if (deOtro.length > 0) {
    const otro = await db.contratoMarco.create({
      data: {
        obra: { connect: { id: obra.id } },
        contratista: {
          create: { tipo: 'contratista', rut: `examen-otro-${obra.id}`, razonSocial: 'Enfierraduras Maipo SpA' },
        },
      },
    })
    for (const persona of deOtro) await asignar(otro.id, otro.contratistaId, persona, false)
  }

  // Como en la obra: primero llega la asistencia y después la ficha del contratista.
  const documentoId = await subir(obra, { tipo: 'asistencia', nombre: 'Asistencia', texto: situacion.hoja })
  await procesar(obra, 'asistencia_recibida', { documentoId, fecha }, 'mandante')

  const dia = comoFecha(fecha)
  const { id: fichaDiariaId } = await db.fichaDiaria.create({
    data: { contratoMarcoId: obra.marcoId, fecha: dia, cerradaEn: new Date() },
  })
  for (const { nombre, rut, faena } of ficha) {
    const declarado = { enFicha: true, fichaDiariaId, faenaDeclarada: faena }
    await db.registroDia.upsert({
      where: { obraId_fecha_rut: { obraId: obra.id, fecha: dia, rut } },
      update: declarado,
      create: { ...declarado, obraId: obra.id, fecha: dia, rut, nombre, asignacionId: ids.get(rut) },
    })
  }
  await procesar(obra, 'ficha_diaria_recibida', { fichaDiariaId, fecha })

  const hallazgos = await db.hallazgo.findMany({
    where: { contratoMarcoId: obra.marcoId, estado: 'abierto' },
    include: { registroDia: true },
  })
  const avisos = await db.aviso.findMany({ where: { obraId: obra.id, evento: { tipo: { not: 'contrato_marco_recibido' } } },
    orderBy: { creadoEn: 'asc' },
  })
  const para = (empresaId: string) => avisos.filter((a) => a.paraEmpresaId === empresaId)
  const contratista = para(obra.contratista.id)
  const mandante = para(obra.mandante.id)

  const problemas: string[] = []
  const encontrados = hallazgos.map((h) => `${h.regla}:${h.registroDia?.nombre}`).sort()
  if (encontrados.join() !== [...esperados].sort().join()) {
    problemas.push(`hallazgos: se esperaba [${esperados}] y quedó [${encontrados}]`)
  }
  const revisar = (quien: string, mensajes: typeof avisos, debeTraer: string[]) => {
    const texto = mensajes.map((a) => a.texto).join('\n')
    if (debeTraer.length === 0 && mensajes.length > 0) problemas.push(`mensaje de más al ${quien}`)
    // «8:05» y «08:05» valen igual.
    for (const dato of debeTraer.filter((d) => !texto.includes(d))) {
      problemas.push(`al ${quien} no se le dice «${dato}»`)
    }
  }
  revisar('contratista', contratista, alContratista)
  revisar('mandante', mandante, alMandante)
  for (const nombre of callar) {
    if (contratista.some((a) => contieneFrase(a.texto, nombre))) {
      problemas.push(`al contratista se le nombra a ${nombre}`)
    }
  }
  if (deOtro.length > 0 && !mandante.some((a) => a.texto.includes('Tomás Leiva'))) {
    problemas.push('nadie avisó al mandante de quien no está registrado')
  }

  console.log(`\n${problemas.length === 0 ? 'ACIERTA' : 'FALLA  '}  ${situacion.nombre}`)
  problemas.forEach((p) => console.log(`  problema: ${p}`))
  hallazgos.forEach((h) => console.log(`  - ${h.regla} (${h.gravedad}, ${h.origen}): ${h.descripcion}`))
  for (const a of avisos) {
    const quien =
      a.paraEmpresaId === obra.contratista.id
        ? 'contratista'
        : a.paraEmpresaId === obra.mandante.id
          ? 'mandante'
          : 'otro contratista'
    console.log(`  → ${quien} (${a.tipo}): ${a.texto.replaceAll('\n', '\n    ')}`)
  }
  return problemas
}

export async function correrAsistencia(almacen: string): Promise<boolean> {
  const lista = situaciones()
  const resultados = await Promise.all(
    lista.map(async (situacion) => {
      const obra = await montarObra(almacen)
      try {
        return await rendir(obra, situacion)
      } catch (error) {
        console.log(`\nFALLA    ${situacion.nombre}\n  error: ${(error as Error).message}`)
        return ['error']
      } finally {
        await borrarObra(obra)
      }
    }),
  )
  const aciertos = resultados.filter((p) => p.length === 0).length
  console.log(`\nControl diario: ${aciertos} de ${lista.length} situaciones.`)
  return aciertos === lista.length
}
