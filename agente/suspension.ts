import { db } from '../lib/db'
import { contratoVigente, fechaLarga, sumarDias } from '../lib/reglas'
import type { Evidencia } from '../lib/tipos'
import { FichaTrabajador } from '../lib/tipos'
import { anotarPasos, guardarCaso } from './casos'
import type { Contexto } from './contexto'

// Suspender el ingreso de quien trabajó en la obra sin estar habilitado. Lo detecta el cruce del
// día (código); aquí se abre el caso con la propuesta, que decide la constructora. Al aprobarla,
// la portería deja de dejarlo pasar (lib/porteria/suspension.ts). Cuando el contratista
// regulariza, el agente lo comprueba y propone levantarla. Todo el texto es de plantilla: no
// hace falta el modelo para decir que alguien no puede entrar.

type Regla = 'no_habilitado' | 'contrato_vencido'

/**
 * La primera oración del fundamento es lo que dice la radio de la portería: corta, general, sin
 * salud ni montos, sin abreviaturas con punto. El resto es para quien decide.
 */
const POR_QUE: Record<Regla, string> = {
  no_habilitado: 'Trabajó sin el ingreso aprobado.',
  contrato_vencido: 'Trabajó sin contrato vigente.',
}

const SE_LEVANTA: Record<Regla, string> = {
  no_habilitado: 'cuando la constructora apruebe su ingreso',
  contrato_vencido: 'cuando llegue firmado el anexo que prorroga su contrato',
}

const esRegla = (regla: string): regla is Regla => regla in POR_QUE

/** Por cada persona que trabajó sin estar habilitada, un caso con la propuesta de suspender su ingreso. */
type Encontrado = { regla: string; registroDiaId: string | null; descripcion: string; evidencias: Evidencia[] }

export async function proponerSuspensiones(contexto: Contexto, fecha: string, nuevos: Encontrado[]) {
  const { marco } = contexto
  for (const hallazgo of nuevos) {
    if (!esRegla(hallazgo.regla) || !hallazgo.registroDiaId) continue
    const registro = await db.registroDia.findUnique({
      where: { id: hallazgo.registroDiaId },
      select: { asignacion: { select: { id: true, contratoMarcoId: true, trabajador: { select: { nombre: true } } } } },
    })
    const asignacion = registro?.asignacion
    // Quien no está entre los trabajadores del contratista no tiene ingreso que suspender: la
    // portería ya no lo deja pasar.
    if (!asignacion || asignacion.contratoMarcoId !== marco.id) continue
    const yaHay = await db.caso.count({
      where: { asignacionId: asignacion.id, tipo: 'suspension_de_ingreso', estado: { not: 'cerrado' } },
    })
    if (yaHay > 0) continue

    const nombre = asignacion.trabajador.nombre
    const regla = hallazgo.regla
    const resumen = `Suspender el ingreso de ${nombre} hasta que se regularice: se levanta ${SE_LEVANTA[regla]}.`
    const fundamento = `${POR_QUE[regla]} ${hallazgo.descripcion} Se levanta ${SE_LEVANTA[regla]}.`
    const contratista = marco.contratista.razonSocial
    const caso = await guardarCaso(contexto, {
      clave: `suspension_de_ingreso:${asignacion.id}:${fecha}`,
      tipo: 'suspension_de_ingreso',
      asignacionId: asignacion.id,
      titulo: `${nombre} trabajó sin estar habilitado`,
      quePasa: hallazgo.descripcion,
      consecuencia: `Mientras trabaje sin estar habilitado, la constructora responde por lo que le pase en la obra.`,
      propuesta: { accion: 'suspender_ingreso', decide: 'mandante', resumen, documentoId: null },
      siNadieResponde: {
        fechaLimite: sumarDias(fecha, 1),
        siguientePaso: 'Recordatorio a la constructora para que decida sobre su ingreso.',
      },
      textos: {
        administrativo: `${hallazgo.descripcion} Le propongo suspender su ingreso hasta que se regularice: la portería no lo dejará pasar. Se levanta ${SE_LEVANTA[regla]}. La decisión es suya.`,
        contratista: `${nombre} trabajó en la obra sin estar habilitado: ${POR_QUE[regla].toLowerCase()} Hay que regularizarlo: queda en regla ${SE_LEVANTA[regla]}.`,
        trabajador: null,
      },
      evidencias: hallazgo.evidencias,
      criterioAplicado: null,
      // El contratista conoce la suspensión solo si la constructora la aprueba: hasta entonces lee
      // que hay que regularizar a la persona.
      pasos: [
        `Detecté que ${nombre} trabajó el ${fechaLarga(fecha)} sin estar habilitado.`,
        { soloPara: 'mandante', texto: `Le propuse a la constructora suspender su ingreso hasta que ${contratista} lo regularice.` },
        { soloPara: 'contratista', texto: `Falta que ${contratista} lo regularice.` },
      ],
    })
    const fila = await db.propuesta.create({
      data: {
        tipo: 'suspension',
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        fundamento,
        eventoId: contexto.evento.id,
      },
    })
    await db.caso.update({ where: { id: caso.id }, data: { propuestaId: fila.id } })
  }
}

/**
 * Las suspensiones que rigen en este contrato marco: si el contratista ya regularizó, el agente lo
 * comprueba y propone levantarla. No la levanta solo: lo decide la constructora.
 */
export async function revisarSuspensiones(contexto: Contexto, hoy: string) {
  const { marco } = contexto
  const casos = await db.caso.findMany({
    where: { contratoMarcoId: marco.id, tipo: 'suspension_de_ingreso', estado: { in: ['esperando_respuesta', 'escalado'] } },
    include: {
      decision: true,
      asignacion: {
        include: {
          trabajador: { select: { nombre: true } },
          documentos: {
            where: { OR: [{ leidoEn: { not: null } }, { origen: 'redactado', tipo: 'anexo' }] },
            orderBy: { creadoEn: 'desc' },
            include: { firmas: { select: { firmante: true, firmadaEn: true } } },
          },
        },
      },
    },
  })
  for (const caso of casos) {
    const suspension = caso.decision
    const asignacion = caso.asignacion
    if (!asignacion || suspension?.tipo !== 'suspension' || suspension.estado !== 'aprobada' || suspension.liberadaEn) continue
    const desde = suspension.decididaEn ?? suspension.creadaEn
    const nombre = asignacion.trabajador.nombre
    const prueba = regularizado(suspension.fundamento, asignacion, hoy, desde)
    if (!prueba) continue
    await db.caso.update({
      where: { id: caso.id },
      data: {
        estado: 'esperando_aprobacion',
        propuesta: {
          accion: 'levantar_suspension',
          decide: 'mandante',
          resumen: `Levantar la suspensión del ingreso de ${nombre}: ${prueba}`,
          documentoId: null,
        },
        plazo: null,
        siguientePaso: null,
      },
    })
    await anotarPasos(contexto, caso.id, [`Comprobé que ${nombre} ya está en regla: ${prueba} Le propuse a la constructora levantar la suspensión.`])
  }
}

type ConDocumentos = {
  ingreso: string
  documentos: { tipo: string; origen: string; nombre: string; lectura: unknown; firmas: { firmante: string; firmadaEn: Date }[] }[]
}

/** Lo que muestra que se regularizó, en una frase, o null si sigue igual. */
function regularizado(fundamento: string, asignacion: ConDocumentos, hoy: string, desde: Date): string | null {
  if (fundamento.startsWith(POR_QUE.no_habilitado)) {
    return asignacion.ingreso === 'aprobado' ? 'la constructora aprobó su ingreso.' : null
  }
  const anexo = asignacion.documentos.find(
    (d) => d.tipo === 'anexo' && d.origen === 'redactado' && d.firmas.some((f) => f.firmante === 'trabajador' && f.firmadaEn > desde),
  )
  if (anexo) return `«${anexo.nombre}» quedó firmado.`
  const leidos = asignacion.documentos.flatMap((d, i) => {
    const ficha = FichaTrabajador.safeParse(d.lectura).data
    return ficha ? [{ documentoId: String(i), ficha }] : []
  })
  const hasta = contratoVigente(leidos).dato('fecha_termino')?.valor
  return hasta && hasta >= hoy ? `su contrato ahora rige hasta el ${fechaLarga(hasta)}.` : null
}
