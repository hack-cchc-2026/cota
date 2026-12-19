import { db } from '../lib/db'
import type { EventoNuevo } from '../lib/eventos'
import {
  avisoDeEspera,
  avisoPorAprobar,
  enHorario,
  esperaDelIngreso,
  fechaEnChile,
  fechaLarga,
  horaEnChile,
  HORAS_PARA_APROBAR,
  maquetaDelContrato,
  NOMBRE_DEL_CONTRATO,
  porCompletar,
  reunirMarco,
  vencioLaEspera,
} from '../lib/reglas'
import type { CampoDeMarco } from '../lib/tipos'
import type { PlazoVencido } from './avisos'
import { anotar } from './bucle'
import { alcanceDe, type Contexto } from './contexto'
import { marcoLeido } from './lecturas'

// El ingreso de un trabajador nuevo entre que se le crea el enlace y que se aprueba su ingreso. El
// contrato se redacta desde una maqueta y los recordatorios son plantillas: nada de esto usa el modelo.

type Vencido = { evento: EventoNuevo; clave: string }

const conEstado = {
  trabajador: true,
  solicitud: true,
  contratoMarco: { include: { obra: true } },
  documentos: { where: { tipo: 'contrato_trabajo' as const }, orderBy: { creadoEn: 'desc' as const }, include: { firmas: true } },
}
const buscarEnCurso = (where: object) =>
  db.asignacion.findMany({ where: { AND: [{ ingreso: 'pendiente' }, where] }, include: conEstado })
type EnCurso = Awaited<ReturnType<typeof buscarEnCurso>>[number]

function estadoDe(a: EnCurso) {
  // El contrato firmado por los dos ya pasó al legajo como documento subido.
  const borrador = a.documentos.find((d) => d.origen === 'redactado') ?? null
  return { solicitud: a.solicitud, borrador, hayContrato: a.documentos.some((d) => d.origen === 'subido') }
}

/** Aceptado por su empleador y sin ningún contrato, ni subido ni redactado. */
const faltaElContrato = (a: EnCurso) =>
  a.solicitud?.estado === 'aceptada' && a.trabajador.rut !== null && a.documentos.length === 0

/** Los contratos por redactar y las esperas que ya cumplieron su plazo. */
export async function ingresosPorMover(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const fecha = fechaEnChile(ahora)
  const deDia = enHorario(Number(horaEnChile(ahora).split(':')[0]))
  const vencidos: Vencido[] = []
  for (const a of await buscarEnCurso({ contratoMarco: { obraId }, solicitud: { isNot: null } })) {
    const comun = {
      tipo: 'plazo_vencido' as const,
      obraId: a.contratoMarco.obraId,
      // Lo que pasa antes del contrato es entre el trabajador y su empleador.
      porCuentaDe: { rol: 'contratista' as const, empresaId: a.contratoMarco.contratistaId },
      contratoMarcoId: a.contratoMarcoId,
      asignacionId: a.id,
      fecha,
    }
    if (faltaElContrato(a)) {
      vencidos.push({ clave: `contrato_por_redactar:${a.id}`, evento: { ...comun, plazo: 'contrato_por_redactar' } })
      continue
    }
    const actual = esperaDelIngreso(estadoDe(a))
    if (!deDia || !actual || !vencioLaEspera(actual.desde, ahora)) continue
    // Con la fecha en la clave, si la espera vuelve a empezar se avisa otra vez.
    vencidos.push({
      clave: `ingreso_detenido:${actual.espera}:${a.id}:${actual.desde.toISOString()}`,
      evento: { ...comun, plazo: 'ingreso_detenido' },
    })
  }
  return [...vencidos, ...(deDia ? await porAprobar(ahora, obraId) : [])]
}

/** Redacta el contrato del trabajador aceptado y se lo deja al contratista para completar y enviar. */
export async function redactarContrato(contexto: Contexto, asignacionId: string) {
  const { marco, evento } = contexto
  const [a] = await buscarEnCurso({ id: asignacionId, contratoMarcoId: marco.id })
  // Mientras tanto subieron el contrato o ya no sigue.
  if (!a || !faltaElContrato(a)) return
  const leido = reunirMarco(await marcoLeido(marco.id))
  const dato = (campo: CampoDeMarco) => leido?.ficha.datos.find((d) => d.campo === campo)?.valor ?? null
  const datos = {
    empresa: { razonSocial: marco.contratista.razonSocial, rut: marco.contratista.rut },
    trabajador: { nombre: a.trabajador.nombre, rut: a.trabajador.rut! },
    obra: { nombre: marco.obra.nombre, direccion: marco.obra.direccion ?? dato('direccion_obra'), mandante: marco.obra.mandante.razonSocial },
    faena: marco.faena ?? dato('faena'),
    terminoMarco: marco.fechaTermino?.toISOString().slice(0, 10) ?? null,
    horarioObra: dato('horario_obra'),
    cargo: a.funcion,
    sueldo: a.sueldo,
    jornada: a.jornada,
  }
  const nombre = NOMBRE_DEL_CONTRATO(marco.obra.nombre)
  const clave = `contrato-redactado:${a.id}`
  await db.$transaction(async (tx) => {
    const documento = await tx.documento.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: a.id,
        tipo: 'contrato_trabajo',
        origen: 'redactado',
        nombre,
        texto: maquetaDelContrato(datos),
      },
    })
    // Es lo que muestra el borrador en la carpeta, con sus botones. Va sin evento porque no es una
    // corrección que el contratista deba: a las 2 horas no se le pasa a la constructora.
    await tx.hallazgo.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: a.id,
        cruce: 'papel_papel',
        regla: 'tiene_contrato',
        gravedad: 'no_apto',
        origen: 'codigo',
        descripcion: 'Falta el contrato de trabajo firmado.',
        evidencias: [{ clase: 'ausencia', documentoId: null, falta: 'Contrato de trabajo firmado' }],
        arregloTipo: 'contrato_corregido',
        arregloResumen: 'Completar el contrato que dejé redactado y enviarlo a firma.',
        arregloDocumentoId: documento.id,
      },
    })
    await tx.asignacion.update({
      where: { id: a.id },
      data: { veredicto: 'no_apto', veredictoRazon: 'Falta el contrato de trabajo firmado. Ya está redactado.', veredictoEn: new Date() },
    })
    const pendientes = porCompletar(datos)
    await tx.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        clave,
        tipo: 'aviso',
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: a.id,
        eventoId: evento.id,
        paraEmpresaId: marco.contratistaId,
        asunto: `El contrato de ${a.trabajador.nombre} está redactado`,
        texto: `Redacté el contrato de ${a.trabajador.nombre} para ${marco.obra.nombre} con lo que dice su contrato marco. Dejé en blanco lo que decide usted: ${pendientes.slice(0, -1).join(', ')} y ${pendientes.at(-1)}. Complételo en su carpeta y envíelo a firma. La maqueta es una propuesta: falta que la confirme el abogado.`,
      },
    })
  })
  await anotar(contexto, 'redactar_contrato', { asignacionId: a.id }, { nombre })
}

/** Le recuerda al contratista en qué está detenido el ingreso de una persona. */
export async function avisarIngresoDetenido({ marco, evento }: Contexto, asignacionId: string) {
  const [a] = await buscarEnCurso({ id: asignacionId, contratoMarcoId: marco.id })
  const actual = a && esperaDelIngreso(estadoDe(a))
  if (!actual || !vencioLaEspera(actual.desde, new Date(evento.creadoEn))) return
  // Con este inicio la constructora no ve el aviso (lib/permisos): todavía es entre el trabajador y
  // su empleador.
  const clave = `solicitud-enviada:espera:${evento.id}`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      clave,
      tipo: 'recordatorio',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      asignacionId,
      eventoId: evento.id,
      paraEmpresaId: marco.contratistaId,
      ...avisoDeEspera(actual.espera, a.trabajador.nombre, fechaLarga(fechaEnChile(actual.desde)), a.solicitud?.modalidadFirma === 'papel'),
    },
  })
}

// ───────── El ingreso por aprobar ─────────

const listos = (obraId: string) =>
  db.asignacion.findMany({
    where: {
      contratoMarco: { obraId },
      veredicto: 'apto',
      veredictoEn: { not: null },
      ingreso: 'pendiente',
      OR: [{ solicitud: null }, { solicitud: { estado: 'aceptada' } }],
    },
    include: { trabajador: true, contratoMarco: { include: { contratista: true } } },
    orderBy: { veredictoEn: 'asc' },
  })

async function porAprobar(ahora: Date, obraId?: string): Promise<Vencido[]> {
  const obras = await db.obra.findMany({
    where: { id: obraId, contratosMarco: { some: { asignaciones: { some: { veredicto: 'apto', ingreso: 'pendiente' } } } } },
  })
  const vencidos: Vencido[] = []
  for (const obra of obras) {
    // Si todavía hay documentos en revisión, se espera para avisar de todos juntos.
    const revisando = await db.evento.count({
      where: { obraId: obra.id, tipo: { in: ['documentos_recibidos', 'carpeta_recibida'] }, estado: { in: ['pendiente', 'en_proceso'] } },
    })
    const personas = await listos(obra.id)
    const ultimo = personas.at(-1)?.veredictoEn
    if (revisando > 0 || !ultimo) continue
    const evento = {
      tipo: 'plazo_vencido' as const,
      plazo: 'ingreso_por_aprobar' as const,
      obraId: obra.id,
      porCuentaDe: { rol: 'mandante' as const, empresaId: obra.mandanteId },
      contratoMarcoId: null,
      asignacionId: null,
      fecha: fechaEnChile(ahora),
    }
    const clave = `ingreso_por_aprobar:${obra.id}:${ultimo.toISOString()}`
    vencidos.push({ clave, evento })
    // Las 2 horas corren desde que se avisó, no desde la revisión: pudo terminar de noche.
    const primero = await db.evento.findUnique({ where: { clave }, select: { creadoEn: true } })
    if (primero && vencioLaEspera(primero.creadoEn, ahora, HORAS_PARA_APROBAR)) {
      vencidos.push({ clave: `${clave}:recordar`, evento: { ...evento, paso: 'recordar' } })
    }
  }
  return vencidos
}

export async function avisarPorAprobar(evento: PlazoVencido) {
  const obra = await db.obra.findFirst({ where: { AND: [{ id: evento.obraId }, alcanceDe(evento).obras] } })
  if (!obra) throw new Error('La obra no existe o no es de esta constructora.')
  const personas = await listos(obra.id)
  if (personas.length === 0) return
  const recordar = evento.paso === 'recordar'
  const clave = `${evento.id}:por-aprobar`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      clave,
      tipo: recordar ? 'recordatorio' : 'aviso',
      obraId: obra.id,
      eventoId: evento.id,
      paraEmpresaId: obra.mandanteId,
      ...avisoPorAprobar(
        personas.map((p) => ({ nombre: p.trabajador.nombre, contratista: p.contratoMarco.contratista.razonSocial })),
        obra.nombre,
        recordar,
      ),
    },
  })
}
