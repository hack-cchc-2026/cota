import { diasJustificados, justificadas } from '../lib/ausencias'
import { db } from '../lib/db'
import {
  cruzarMes,
  diasDeTrabajo,
  fechaEnChile,
  limiteDelMes,
  mesAnterior,
  mismoNombre,
  nombreDelMes,
  pesos,
  sumarDias,
  type HallazgoDelMes,
  type ReglaDelMes,
  type Retencion,
} from '../lib/reglas'
import type { Evento as FilaDeEvento } from '../prisma/generated/client'
import { calendarioOSupuesto } from './calendario'
import { alcanceDe, type Contexto } from './contexto'
import { fichaMensual } from './lecturas'
import { porcentajesDeRiesgo } from '../lib/riesgo'
import { riesgoDelMes } from './riesgo'

const TIPOS_DEL_CIERRE = ['planilla_cotizaciones', 'planilla_pago', 'otro'] as const

// A quién se le avisa cada problema, según agente/instrucciones/08-control-mensual.md. Que falte un
// papel se le recuerda al contratista; al mandante, recién cuando vence el plazo.
const AVISAR: Record<ReglaDelMes, ('contratista' | 'mandante')[]> = {
  falta_f30_1: ['contratista'],
  falta_planilla: ['contratista'],
  papel_no_corresponde: ['contratista'],
  sin_asistencia: ['mandante'],
  sin_cotizar: ['contratista', 'mandante'],
  dias_sin_cotizar: ['contratista', 'mandante'],
  dias_sin_pagar: ['contratista', 'mandante'],
  falta_en_f30_1: ['contratista', 'mandante'],
  cotizado_sin_asistencia: ['contratista'],
  declara_deuda: ['contratista', 'mandante'],
  fila_no_se_lee: ['contratista'],
}

const primerDia = (periodo: string) => new Date(`${periodo}-01T00:00:00Z`)

/** De qué mes trata un evento del cierre, o null si es de otra cosa. */
export function periodoDe(evento: Pick<FilaDeEvento, 'tipo' | 'datos'> | null): string | null {
  const datos = evento?.datos as { periodo?: string; fecha?: string; plazo?: string } | undefined
  if (evento?.tipo === 'cierre_de_mes_recibido') return datos?.periodo ?? null
  if (evento?.tipo === 'plazo_vencido' && datos?.plazo === 'cierre_de_mes' && datos.fecha) {
    return mesAnterior(datos.fecha)
  }
  return null
}

/** Deja en el mes los papeles que llegaron. Un id ajeno no aparece y el evento falla. */
export async function recibirPapeles({ evento, marco }: Contexto, ids: string[], periodo: string) {
  const unicos = [...new Set(ids)]
  const { count } = await db.documento.updateMany({
    where: {
      AND: [
        {
          id: { in: unicos },
          contratoMarcoId: marco.id,
          asignacionId: null,
          tipo: { in: [...TIPOS_DEL_CIERRE] },
        },
        alcanceDe(evento).documentos,
      ],
    },
    data: { fecha: primerDia(periodo) },
  })
  if (count !== unicos.length) {
    throw new Error('El evento trae papeles que no son del cierre de este contrato marco.')
  }
}

/** Días en que cada persona de este contratista marcó asistencia en el mes. */
async function diasTrabajados({ marco }: Contexto, periodo: string) {
  const desde = primerDia(periodo)
  const hasta = new Date(Date.UTC(desde.getUTCFullYear(), desde.getUTCMonth() + 1, 1))
  const registros = await db.registroDia.findMany({
    where: {
      obraId: marco.obraId,
      fecha: { gte: desde, lt: hasta },
      enAsistencia: true,
      OR: [
        { asignacion: { contratoMarcoId: marco.id } },
        // Alguien sin asignación también trabajó, si la ficha o el libro dicen con quién vino.
        {
          asignacionId: null,
          OR: [
            { fichaDiaria: { contratoMarcoId: marco.id } },
            { asistenciaDocumento: { contratoMarcoId: marco.id } },
          ],
        },
      ],
    },
    orderBy: { nombre: 'asc' },
    include: { asignacion: { select: { sueldo: true } } },
  })
  const porPersona = new Map<
    string,
    { asignacionId: string | null; nombre: string; rut: string; dias: number; sueldo: number | null }
  >()
  for (const { asignacionId, nombre, rut, asignacion } of registros) {
    const persona = porPersona.get(rut) ?? { asignacionId, nombre, rut, dias: 0, sueldo: null }
    persona.dias++
    persona.asignacionId ??= asignacionId
    persona.sueldo ??= asignacion?.sueldo ?? null
    porPersona.set(rut, persona)
  }
  return [...porPersona.values()]
}

/** Cuántos días de trabajo del mes tiene justificados cada persona, y si fueron todos. */
export async function ausentesDelMes(contratoMarcoId: string, periodo: string) {
  const primero = `${periodo}-01`
  const ultimo = sumarDias(`${sumarDias(primero, 31).slice(0, 7)}-01`, -1)
  const ausencias = (await justificadas({ contratoMarcoId })).filter((a) => a.desde <= ultimo && a.hasta >= primero)
  if (ausencias.length === 0) return []
  const dias = diasDeTrabajo(primero, ultimo, await calendarioOSupuesto(contratoMarcoId))
  return [...new Set(ausencias.map((a) => a.asignacionId))].flatMap((asignacionId) => {
    const suyos = diasJustificados(ausencias, asignacionId, dias).length
    return suyos > 0 ? [{ asignacionId, todoElMes: suyos === dias.length }] : []
  })
}

/** Quienes tienen justificados todos los días del mes en que la obra abrió para su empresa. */
async function ausentesTodoElMes(contratoMarcoId: string, periodo: string) {
  const ids = (await ausentesDelMes(contratoMarcoId, periodo)).filter((a) => a.todoElMes).map((a) => a.asignacionId)
  const asignaciones = await db.asignacion.findMany({ where: { id: { in: ids } }, include: { trabajador: true } })
  return asignaciones.map(({ id, trabajador }) => ({ asignacionId: id, nombre: trabajador.nombre, rut: trabajador.rut ?? '' }))
}

/**
 * Una licencia puede llegar cuando el mes ya se cruzó. Si ahora la persona tiene todo el mes
 * justificado, la pregunta de por qué estaba cotizada sin marcar queda aclarada. Devuelve los meses en que
 * se aclaró algo.
 */
export async function aclararCotizado(ausencia: { asignacionId: string; contratoMarcoId: string }): Promise<string[]> {
  const aclarados = new Set<string>()
  const { asignacionId, contratoMarcoId } = ausencia
  const abiertos = await db.hallazgo.findMany({
    where: { contratoMarcoId, cruce: 'practica_pago', regla: 'cotizado_sin_asistencia', estado: 'abierto' },
    include: { evento: true },
  })
  for (const { id, descripcion, evento } of abiertos) {
    const periodo = periodoDe(evento)
    if (!periodo) continue
    const persona = (await ausentesTodoElMes(contratoMarcoId, periodo)).find((p) => p.asignacionId === asignacionId)
    if (!persona || !mismoNombre(persona.nombre, descripcion.split(' aparece en la planilla')[0]!)) continue
    await db.hallazgo.update({ where: { id }, data: { estado: 'resuelto', resueltoEn: new Date() } })
    aclarados.add(periodo)
  }
  return [...aclarados]
}

const SIN_EL_PAPEL = ['falta_f30_1', 'falta_planilla', 'papel_no_corresponde']

/** Los papeles obligatorios del mes que no han llegado o no sirven. null si acaban de llegar y falta revisarlos. */
export async function papelesPendientes(contratoMarcoId: string, periodo: string): Promise<string[] | null> {
  const [enCola, papeles, observados] = await Promise.all([
    db.evento.count({
      where: {
        tipo: 'cierre_de_mes_recibido',
        estado: { in: ['pendiente', 'en_proceso'] },
        AND: [
          { datos: { path: ['contratoMarcoId'], equals: contratoMarcoId } },
          { datos: { path: ['periodo'], equals: periodo } },
        ],
      },
    }),
    db.documento.count({
      where: { contratoMarcoId, asignacionId: null, tipo: { in: [...TIPOS_DEL_CIERRE] }, fecha: primerDia(periodo) },
    }),
    db.hallazgo.findMany({
      where: { contratoMarcoId, cruce: 'practica_pago', estado: 'abierto', regla: { in: SIN_EL_PAPEL } },
      include: { evento: true },
      orderBy: { creadoEn: 'asc' },
    }),
  ])
  if (enCola > 0) return null
  const mes = nombreDelMes(periodo)
  if (papeles === 0) return [`Falta el certificado F30-1 de ${mes}.`, `Falta la planilla de cotizaciones de ${mes}.`]
  return observados.filter((h) => periodoDe(h.evento) === periodo).map((h) => h.descripcion)
}

async function evaluarMes(contexto: Contexto, periodo: string) {
  const { marco } = contexto
  const documentos = await db.documento.findMany({
    where: {
      contratoMarcoId: marco.id,
      asignacionId: null,
      tipo: { in: [...TIPOS_DEL_CIERRE] },
      fecha: primerDia(periodo),
    },
    orderBy: { creadoEn: 'asc' },
  })
  const [papeles, trabajados, ausentes] = await Promise.all([
    Promise.all(documentos.map(async (d) => ({ documentoId: d.id, ficha: await fichaMensual(d) }))),
    diasTrabajados(contexto, periodo),
    ausentesTodoElMes(marco.id, periodo),
  ])
  return cruzarMes({
    periodo,
    contratista: { nombre: marco.contratista.razonSocial, rut: marco.contratista.rut },
    obra: marco.obra.nombre,
    trabajados,
    ausentes,
    papeles,
    porcentajes: porcentajesDeRiesgo(),
  })
}

/**
 * Cruza el mes y lo guarda: los días de cada trabajador, los hallazgos que aparecen y los que se
 * aclararon. Si venció el plazo y algo sigue sin calzar, deja pedida la propuesta de retención.
 */
export async function cerrarMes(contexto: Contexto, periodo: string, hoy: string) {
  const { evento, marco } = contexto
  const { cierres, hallazgos, retencion } = await evaluarMes(contexto, periodo)

  for (const { asignacionId, dias, diasCotizados, diasPagados, montoPagado } of cierres) {
    if (!asignacionId) continue
    const valores = { diasTrabajados: dias, diasCotizados, diasPagados, montoPagado }
    await db.cierreMes.upsert({
      where: { asignacionId_periodo: { asignacionId, periodo } },
      update: valores,
      create: { ...valores, asignacionId, periodo },
    })
  }
  await guardar(contexto, periodo, hallazgos)

  const porPlazo = evento.tipo === 'plazo_vencido'
  const vencido = porPlazo || hoy > limiteDelMes(periodo)
  for (const { regla } of hallazgos) {
    // Al vencer el plazo, quien tiene que decidir es el mandante.
    if (!porPlazo) AVISAR[regla].forEach((quien) => contexto.porAvisar.add(quien))
  }

  const anteriores = (
    await db.propuesta.findMany({
      where: { contratoMarcoId: marco.id, tipo: 'retencion' },
      include: { evento: true },
    })
  ).filter((p) => periodoDe(p.evento) === periodo)
  const pendiente = anteriores.find((p) => p.estado === 'pendiente') ?? null
  // Lo que una persona ya decidió sobre este mes no se vuelve a proponer.
  const decidida = anteriores.some((p) => p.estado !== 'pendiente')
  // Si ya está propuesta por otro evento, el plazo no la vuelve a avisar.
  const yaAvisada = porPlazo && pendiente !== null && pendiente.eventoId !== evento.id
  if (vencido && retencion && !decidida && !yaAvisada) {
    contexto.retencion = { ...retencion, propuestaId: pendiente?.id ?? null }
    contexto.riesgo = await riesgoDelMes({ contratoMarcoId: marco.id, periodo, deuda: retencion.monto, hoy })
    contexto.porAvisar.add('mandante')
  }
  return { cierres, hallazgos, vencido, pendiente: pendiente !== null }
}

async function guardar({ evento, marco }: Contexto, periodo: string, hallazgos: HallazgoDelMes[]) {
  // Si el evento se reintenta, sus hallazgos se hacen de nuevo.
  await db.hallazgo.deleteMany({
    where: { contratoMarcoId: marco.id, cruce: 'practica_pago', eventoId: evento.id },
  })
  const abiertos = (
    await db.hallazgo.findMany({
      where: { contratoMarcoId: marco.id, cruce: 'practica_pago', estado: 'abierto' },
      include: { evento: true, cierreMes: { select: { periodo: true } } },
    })
  ).filter((h) => (h.evento ? periodoDe(h.evento) : h.cierreMes?.periodo) === periodo)

  const clave = (h: { regla: string; descripcion: string }) => `${h.regla}:${h.descripcion}`
  const actuales = new Set(hallazgos.map(clave))
  const conocidos = new Set(abiertos.map(clave))
  const cierres = await db.cierreMes.findMany({
    where: { periodo, asignacion: { contratoMarcoId: marco.id } },
  })
  await db.$transaction([
    db.hallazgo.updateMany({
      where: { id: { in: abiertos.filter((h) => !actuales.has(clave(h))).map((h) => h.id) } },
      data: { estado: 'resuelto', resueltoEn: new Date() },
    }),
    // Con papeles nuevos se vuelve a pedir todo lo que falta, así que el plazo parte de nuevo.
    db.hallazgo.updateMany({
      where: {
        id: {
          in:
            evento.tipo === 'cierre_de_mes_recibido'
              ? abiertos.filter((h) => actuales.has(clave(h))).map((h) => h.id)
              : [],
        },
      },
      data: { eventoId: evento.id },
    }),
    ...hallazgos
      .filter((h) => !conocidos.has(clave(h)))
      .map(({ arreglo, ...hallazgo }) =>
        db.hallazgo.create({
          data: {
            ...hallazgo,
            cruce: 'practica_pago',
            obraId: marco.obraId,
            contratoMarcoId: marco.id,
            cierreMesId: cierres.find((c) => c.asignacionId === hallazgo.asignacionId)?.id,
            eventoId: evento.id,
            arregloTipo: arreglo?.tipo,
            arregloResumen: arreglo?.resumen,
          },
        }),
      ),
  ])
}

/** Cuándo se le escribió al contratista por este mes, en eventos anteriores. */
export async function pedidosAnteriores({ evento, marco }: Contexto, periodo: string) {
  const avisos = await db.aviso.findMany({
    where: {
      contratoMarcoId: marco.id,
      paraEmpresaId: marco.contratistaId,
      eventoId: { not: evento.id },
    },
    include: { evento: true },
    orderBy: { creadoEn: 'asc' },
  })
  return avisos.flatMap((a) =>
    a.evento && periodoDe(a.evento) === periodo
      ? [{ fecha: fechaEnChile(a.evento.creadoEn), texto: a.texto }]
      : [],
  )
}

const porciento = (n: number) => `${n.toLocaleString('es-CL', { maximumFractionDigits: 2 })} %`

/**
 * El cálculo lo escribe el código, para que nunca lo haga el modelo. La estimación de los días sin
 * cotizar es la misma cuenta del monto en riesgo de la obra (lib/riesgo/calculo.ts), así que las dos
 * pantallas no se contradicen. El sueldo de cada persona no se escribe: solo de dónde sale.
 */
export function explicarCalculo({ monto, detalle, estimado, deudas }: Retencion): string {
  if (detalle.length === 0 && deudas.length === 0) {
    return 'Sin monto: faltan los papeles con qué calcularlo.'
  }
  const personas = detalle.map(({ nombre, dias, conSueldo }) =>
    `${nombre}: ${dias} ${dias === 1 ? 'día trabajado' : 'días trabajados'} sin cotizar${
      conSueldo ? '.' : '. Su contrato no trae el sueldo, así que no entra en la estimación.'
    }`,
  )
  const cuenta: string[] = []
  if (estimado) {
    const { porcentajes } = estimado
    const todos = [...porcentajes.descuentosAlTrabajador, ...porcentajes.cargoDelEmpleador]
    const tasa = todos.reduce((total, p) => total + p.porcentaje, 0)
    cuenta.push(
      `Base de cada día: el sueldo de su contrato de trabajo dividido en ${porcentajes.diasDelMes} días.`,
      `Cotizaciones que faltan, ${porciento(tasa)} de esa base: ${todos.map((p) => `${p.nombre} ${porciento(p.porcentaje)}`).join('; ')}.`,
      ...(todos.some((p) => p.porConfirmar)
        ? ['Estos porcentajes están por confirmar con el abogado y con Previred: cambian con la AFP de cada persona, el tipo de contrato y la mutual.']
        : []),
      `Estimación de los días sin cotizar: ${pesos(estimado.monto)}. Es la misma cuenta del monto en riesgo de la obra.`,
    )
  } else if (detalle.length > 0) {
    cuenta.push('Sin estimación: ningún contrato de quienes tienen días sin cotizar trae el sueldo.')
  }
  const declaradas = deudas.map((d) =>
    d.monto === null
      ? 'Deuda o reclamo que declara el F30-1, sin monto escrito'
      : `Deuda o reclamo que declara el F30-1: ${pesos(d.monto)}`,
  )
  const ambas =
    estimado && declaradas.length > 0
      ? ['La deuda declarada y los días sin cotizar no se suman, porque pueden ser por lo mismo: se toma la mayor.']
      : []
  const total =
    monto === null
      ? 'Sin monto: los papeles no traen todos los valores con qué calcularlo.'
      : `Total: ${pesos(monto)}. Es una referencia para decidir, no lo que se le debe a cada trabajador.`
  return [...personas, ...cuenta, ...declaradas, ...ambas, total].join('\n')
}
