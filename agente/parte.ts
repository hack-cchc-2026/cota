import { db } from '../lib/db'
import { fechaConAno, fechaLarga } from '../lib/reglas'
import { PropuestaDelCaso, type Evento, type ResultadoDeEvento } from '../lib/tipos'
import { anotar, correrBucle } from './bucle'
import { casosAbiertos } from './casos'
import { abrirContexto, alcanceDe } from './contexto'
import { correccionesDeLaObra, legajoDelTrabajador } from './herramientas/consultar'
import { abrirCaso, redactarBorrador } from './herramientas/casos'
import { sistemaDeCasos } from './sistema-casos'
import { prepararSituaciones, situacionesDe } from './situaciones'

type Parte = Extract<Evento, { tipo: 'parte_de_la_manana' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

export const HERRAMIENTAS_DEL_PARTE = [
  correccionesDeLaObra,
  legajoDelTrabajador,
  redactarBorrador,
  abrirCaso,
]

/**
 * Mira los próximos días de la obra, abre o actualiza un caso por cada cosa que viene y le deja al
 * administrador de obra un plan corto: qué ya quedó listo y qué necesita a alguien.
 */
export async function parteDeLaManana(evento: Parte): Promise<Salida> {
  const obra = await db.obra.findFirst({
    where: { AND: [{ id: evento.obraId }, alcanceDe(evento).obras] },
    include: {
      contratosMarco: {
        where: { asignaciones: { some: { ingreso: 'aprobado' } } },
        select: { id: true },
      },
    },
  })
  if (!obra || evento.porCuentaDe.rol !== 'mandante') {
    throw new Error('La obra no existe o no es de esta constructora.')
  }

  const salidas = await Promise.all(
    obra.contratosMarco.map(({ id }) => revisarMarco(evento, id)),
  )
  await entregarParte(evento, obra)
  return {
    estado: salidas.some((s) => s.estado !== 'terminado') ? 'tope_de_vueltas' : 'terminado',
    vueltas: salidas.reduce((total, s) => total + s.vueltas, 0),
  }
}

async function revisarMarco(evento: Parte, contratoMarcoId: string): Promise<Salida> {
  const contexto = await abrirContexto(evento, contratoMarcoId)
  const { situaciones } = await prepararSituaciones(contexto, evento.fecha)
  const enMarcha = await casosAbiertos(contratoMarcoId)
  const cerradas = new Set(
    (
      await db.caso.findMany({
        where: { clave: { in: [...situaciones.keys()] }, estado: 'cerrado' },
        select: { clave: true },
      })
    ).map((c) => c.clave),
  )
  const porAtender = [...situaciones.values()].filter((s) => !cerradas.has(s.clave))
  await anotar(
    contexto,
    'revisar_proximos_dias',
    { fecha: evento.fecha },
    { situaciones: porAtender.map((s) => s.clave), enMarcha: enMarcha.map((c) => c.clave) },
  )
  if (porAtender.length === 0) return { estado: 'terminado', vueltas: 0 }

  const { marco } = contexto
  return correrBucle({
    contexto,
    herramientas: HERRAMIENTAS_DEL_PARTE,
    sistema: sistemaDeCasos(),
    pedido: JSON.stringify({
      evento: 'Parte de la mañana: lo que viene en los próximos días',
      hoy: evento.fecha,
      hoyEnPalabras: fechaLarga(evento.fecha),
      obra: marco.obra.nombre,
      constructora: marco.obra.mandante.razonSocial,
      contratista: marco.contratista.razonSocial,
      faena: marco.faena,
      situaciones: porAtender.map(({ evidencias: _, ...s }) => s),
      casosEnMarcha: enMarcha.map((c) => ({
        clave: c.clave,
        titulo: c.titulo,
        estado: c.estado,
        plazo: c.plazo?.toISOString().slice(0, 10) ?? null,
        pasos: c.pasos.map((p) => `${p.creadoEn.toISOString().slice(0, 10)}: ${p.texto}`),
      })),
    }),
    loQueFalta: () => {
      const faltan = porAtender.filter((s) => !situacionesDe(contexto).abiertos.has(s.clave))
      return faltan.length > 0
        ? `Falta abrir el caso de: ${faltan.map((s) => s.clave).join(', ')}.`
        : null
    },
  })
}

/** El parte lo escribe el código con lo que quedó en los casos: el modelo no lo puede inflar. */
async function entregarParte(evento: Parte, obra: { id: string; nombre: string; mandanteId: string }) {
  const casos = await db.caso.findMany({
    where: { obraId: obra.id, estado: { not: 'cerrado' } },
    include: { contratoMarco: { include: { contratista: true } } },
    orderBy: [{ plazo: 'asc' }, { abiertoEn: 'asc' }],
  })
  const quien = (c: (typeof casos)[number]) => c.contratoMarco?.contratista.razonSocial ?? 'la constructora'
  const porAprobar = casos.filter((c) => c.estado === 'esperando_aprobacion')
  const enMarcha = casos.filter((c) => c.estado !== 'esperando_aprobacion' && c.eventoId === evento.id)
  const esperando = casos.filter((c) => c.estado !== 'esperando_aprobacion' && c.eventoId !== evento.id)

  const linea = (c: (typeof casos)[number]) => {
    const propuesta = PropuestaDelCaso.safeParse(c.propuesta).data
    const decide = propuesta?.decide === 'mandante' ? 'la decides tú' : `decide ${quien(c)}`
    if (c.estado === 'esperando_aprobacion' && propuesta) return `- ${c.titulo}. ${propuesta.resumen.replace(/\.$/, "")} (${decide}).`
    const plazo = c.plazo ? ` Si no hay respuesta el ${fechaConAno(c.plazo.toISOString().slice(0, 10))}: ${c.siguientePaso ?? 'sigo yo'}` : ''
    return `- ${c.titulo}.${plazo}`
  }
  const bloque = (titulo: string, lista: typeof casos) =>
    lista.length > 0 ? [`${titulo}:`, ...lista.map(linea), ''] : []

  const total = casos.length
  const cabeza =
    total === 0
      ? `En ${obra.nombre} no viene nada que necesite atención en los próximos días.`
      : `En ${obra.nombre} hay ${total === 1 ? 'una cosa' : `${total} cosas`} en curso. ${
          porAprobar.length > 0
            ? `${porAprobar.length === 1 ? 'Una necesita' : `${porAprobar.length} necesitan`} una aprobación; el documento ya está redactado.`
            : 'Ninguna necesita una aprobación hoy.'
        }`
  const texto = [
    cabeza,
    '',
    ...bloque('Esperan aprobación', porAprobar),
    ...bloque('Las dejé en marcha hoy', enMarcha),
    ...bloque('Siguen esperando respuesta', esperando),
  ]
    .join('\n')
    .trim()

  const clave = `${evento.id}:parte`
  await db.aviso.upsert({
    where: { clave },
    update: { texto },
    create: {
      clave,
      tipo: 'aviso',
      obraId: obra.id,
      eventoId: evento.id,
      paraEmpresaId: obra.mandanteId,
      asunto: `Parte de la mañana del ${fechaLarga(evento.fecha)}`,
      texto,
    },
  })
}
