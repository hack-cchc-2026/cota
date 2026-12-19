import { readFileSync } from 'node:fs'
import path from 'node:path'
import { db } from '../lib/db'
import {
  citar,
  contratoVigente,
  fechaEnChile,
  fechaLarga,
  respaldosPara,
  reunirMarco,
  ReglasDeDesvinculacion,
  revisarDesvinculacion,
  tipoDeContrato,
  type RevisionDeDesvinculacion,
} from '../lib/reglas'
import { Evidencia, FichaTrabajador, type AccionPropuesta, type Evento, type ResultadoDeEvento } from '../lib/tipos'
import { ausenciasParaElTermino } from './ausencias'
import { anotar, correrBucle } from './bucle'
import { abrirContexto, buscarAsignacion } from './contexto'
import { correccionesDeLaObra } from './herramientas/consultar'
import { abrirCaso, redactarBorrador } from './herramientas/casos'
import { marcoLeido } from './lecturas'
import { respaldosLegales } from './respaldos'
import { sistemaDeCasos } from './sistema-casos'
import { registrarSituaciones, type SituacionDelCaso } from './situaciones'

type Pedido = Extract<Evento, { tipo: 'revision_de_desvinculacion' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

const REGLAS_DE_COTIZACION = ['sin_cotizar', 'dias_sin_cotizar']

/** Las reglas se leen en cada revisión: el abogado las corrige sin tocar código. */
function reglas(): ReglasDeDesvinculacion {
  const archivo = path.join(process.cwd(), 'contenido', 'legal', 'desvinculacion.json')
  return ReglasDeDesvinculacion.parse(JSON.parse(readFileSync(archivo, 'utf8')))
}

/**
 * Con un impedimento, la carta queda redactada pero no se propone firmarla. Si solo falta confirmar
 * lo que la plataforma no puede ver, se propone: el contratista lo confirma antes de aprobarla.
 */
function accionesPosibles({ conclusion, riesgos }: RevisionDeDesvinculacion): AccionPropuesta[] {
  if (conclusion === 'frenar') return ['resolver_antes']
  return riesgos.length > 0 ? ['enviar_a_firma', 'resolver_antes'] : ['enviar_a_firma']
}

/**
 * El contratista quiere desvincular a alguien. Antes de que firme nada, el código revisa la causal,
 * las fechas y lo que impediría el término; el agente lo explica, redacta la carta y propone el
 * orden. Nunca dice que es legal: dice qué ve, qué no puede ver y que decide la persona.
 */
export async function revisarPedidoDeDesvinculacion(evento: Pedido): Promise<Salida> {
  if (evento.porCuentaDe.rol !== 'contratista') {
    throw new Error('La desvinculación la pide el empleador, que es el contratista.')
  }
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const asignacion = await buscarAsignacion(contexto, evento.asignacionId)
  const hoy = fechaEnChile(new Date(evento.creadoEn))

  const { dato, datos: contrato } = contratoVigente(
    asignacion.documentos.flatMap(({ id, lectura }) => {
      const ficha = FichaTrabajador.safeParse(lectura).data
      return ficha ? [{ documentoId: id, ficha }] : []
    }),
  )
  const termino = dato('fecha_termino')
  const marco = reunirMarco(await marcoLeido(contexto.marco.id))
  const faenaHasta = marco?.ficha.datos.find((d) => d.campo === 'fecha_termino')?.valor ?? null

  const [deCotizacion, cierres] = await Promise.all([
    db.hallazgo.findMany({
      where: { asignacionId: asignacion.id, estado: 'abierto', regla: { in: REGLAS_DE_COTIZACION } },
      include: { cierreMes: true },
    }),
    db.cierreMes.count({ where: { asignacionId: asignacion.id } }),
  ])

  const revision = revisarDesvinculacion({
    reglas: reglas(),
    causal: evento.causal,
    hoy,
    fechaTermino: evento.fechaTermino,
    tipo: tipoDeContrato(dato('plazo')?.valor, termino?.valor),
    contratoHasta: termino?.valor ?? null,
    faenaHasta,
    cotizacionesPendientes:
      cierres === 0 && deCotizacion.length === 0
        ? null
        : deCotizacion.map((h) => ({ periodo: h.cierreMes?.periodo ?? 'sin mes', descripcion: h.descripcion })),
    licenciaMedica: null,
    fuero: null,
    ...(await ausenciasParaElTermino(asignacion.id, hoy, evento.fechaTermino)),
  })
  await anotar(contexto, 'revisar_desvinculacion', { asignacionId: asignacion.id, causal: evento.causal }, revision)

  const evidencias: Evidencia[] = [
    ...deCotizacion.flatMap((h) => Evidencia.array().safeParse(h.evidencias).data ?? []),
    ...(termino ? [termino.cita] : []),
  ]
  const clave = `desvinculacion:${asignacion.id}:${evento.fechaTermino}`
  const situacion: SituacionDelCaso = {
    tipo: 'desvinculacion',
    clave,
    asignacionId: asignacion.id,
    nombre: asignacion.trabajador.nombre,
    revision,
    evidencias:
      evidencias.length > 0
        ? evidencias
        : [{ clase: 'ausencia', documentoId: null, falta: 'Contrato de trabajo leído' }],
    contratoDelTrabajador: contrato,
    borrador: 'carta',
    acciones: accionesPosibles(revision),
    alTrabajador: false,
  }
  const estado = registrarSituaciones(contexto, hoy, new Map([[clave, situacion]]))

  const salida = await correrBucle({
    contexto,
    herramientas: [correccionesDeLaObra, redactarBorrador, abrirCaso],
    sistema: sistemaDeCasos(),
    pedido: JSON.stringify({
      evento: 'El contratista pide desvincular a un trabajador',
      hoy,
      hoyEnPalabras: fechaLarga(hoy),
      obra: contexto.marco.obra.nombre,
      contratista: contexto.marco.contratista.razonSocial,
      trabajador: asignacion.trabajador.nombre,
      fechaDeTerminoPedida: evento.fechaTermino,
      loQueCuentaElContratista: evento.hechos,
      situacion: { ...situacion, evidencias: undefined },
    }),
    loQueFalta: () => (estado.abiertos.has(clave) ? null : `Falta abrir el caso ${clave}.`),
  })
  await anotarRespaldos(clave, evento.id, revision)
  return salida
}

/** En qué se apoya la revisión, como pasos del caso. Lo escribe el código y, si se revisa otra vez, se reemplaza. */
async function anotarRespaldos(clave: string, eventoId: string, { causal, impedimentos, riesgos }: RevisionDeDesvinculacion) {
  const caso = await db.caso.findUnique({ where: { clave }, select: { id: true, estado: true } })
  if (!caso || caso.estado === 'cerrado') return
  const reglas = [...(causal ? [causal.clave] : []), ...[...impedimentos, ...riesgos].map((o) => o.clave)]
  const citados = respaldosPara(respaldosLegales(), 'contratista', reglas)
  const prefijo = `respaldo:${caso.id}:`
  await db.$transaction([
    db.pasoCaso.deleteMany({ where: { casoId: caso.id, clave: { startsWith: prefijo } } }),
    db.pasoCaso.createMany({
      data: citados.map((r) => ({ casoId: caso.id, clave: `${prefijo}${r.clave}`, eventoId, texto: `Respaldo: ${citar(r)}` })),
    }),
  ])
}
