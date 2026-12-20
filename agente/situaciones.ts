import { diasJustificados, justificadas } from '../lib/ausencias'
import { db } from '../lib/db'
import {
  contratoVigente,
  reunirMarco,
  situacionesDelParte,
  type FechaCitada,
  type RevisionDeDesvinculacion,
  type Situacion,
} from '../lib/reglas'
import { FichaTrabajador, type AccionPropuesta, type Evidencia } from '../lib/tipos'
import type { Contexto } from './contexto'
import { comoFecha, hojasDelDia } from './dia'
import { tipoDeContrato } from '../lib/reglas/desvinculacion'
import { marcoLeido } from './lecturas'

// Lo que el código encontró para el parte, y lo que el agente va haciendo con cada situación en
// esta ejecución. Vive aparte del contexto general para no cambiar las demás corridas.

type Desvinculacion = {
  tipo: 'desvinculacion'
  clave: string
  asignacionId: string
  nombre: string
  revision: RevisionDeDesvinculacion
}

export type SituacionDelCaso = (Situacion | Desvinculacion) & {
  evidencias: Evidencia[]
  /** Los datos del contrato del trabajador, para redactar el anexo o la carta sin inventar. */
  contratoDelTrabajador: Record<string, string> | null
  /** El documento que tiene que quedar redactado antes de abrir el caso. */
  borrador: 'anexo' | 'carta' | null
  /** Lo que el agente puede proponer en esta situación. */
  acciones: AccionPropuesta[]
  /** Si al trabajador se le puede escribir sobre esto. */
  alTrabajador: boolean
  /** Dónde lo resuelve el contratista, para decírselo en el mensaje. */
  dondeSeResuelve?: string
}

const QUE_SE_HACE: Record<Situacion['tipo'], Pick<SituacionDelCaso, 'borrador' | 'acciones' | 'alTrabajador' | 'dondeSeResuelve'>> = {
  contrato_por_vencer: { borrador: 'anexo', acciones: ['enviar_a_firma'], alTrabajador: true },
  termino_de_contrato: { borrador: 'carta', acciones: ['enviar_a_firma'], alTrabajador: true },
  papel_por_vencer: { borrador: null, acciones: ['pedir_documento'], alTrabajador: true },
  ausencias_repetidas: { borrador: null, acciones: ['pedir_documento', 'no_hacer_nada'], alTrabajador: false,
    dondeSeResuelve:
      'El contratista registra el permiso, la falta o la licencia en «Permisos y faltas» y ahí se redacta el comprobante para que lo firmen los dos. De una licencia basta el folio y las fechas.',
  },
}

/** Contrato por vencer que no admite prórroga por anexo: no hay borrador ni se escribe al trabajador. */
const SIN_PRORROGA: Pick<SituacionDelCaso, 'borrador' | 'acciones' | 'alTrabajador'> = {
  borrador: null,
  acciones: ['resolver_antes', 'no_hacer_nada'],
  alTrabajador: false,
}

export type Seguimiento = {
  casoId: string
  paso: 'recordar' | 'escalar'
  motivo: 'sin_respuesta' | 'vencio'
}

export type EstadoDelParte = {
  hoy: string
  situaciones: Map<string, SituacionDelCaso>
  /** Casos con plazo vencido: el código ya decidió si toca recordar o escalar. */
  seguir: Map<string, Seguimiento>
  seguidos: Set<string>
  borradores: Map<string, string>
  abiertos: Set<string>
}

const estados = new WeakMap<Contexto, EstadoDelParte>()

export function situacionesDe(contexto: Contexto): EstadoDelParte {
  const estado = estados.get(contexto)
  if (!estado) throw new Error('Esta ejecución no tiene situaciones del parte.')
  return estado
}

const PAPEL: Record<string, string> = {
  examen_altura: 'examen de altura física',
  permiso_trabajo: 'permiso de trabajo',
}

const cita = (f: FechaCitada): Evidencia => ({
  clase: 'cita',
  documentoId: f.documentoId,
  pagina: f.pagina,
  texto: f.texto,
})

const comoTexto = (d: Date) => d.toISOString().slice(0, 10)

/**
 * Los días en que se sabe quién vino de este contratista: alguien suyo marcó, o llegó una hoja de
 * toda la obra. El libro de otro contratista no dice nada de su gente.
 */
async function diasConAsistencia(marco: { id: string; obraId: string }, desde: string, hoy: string) {
  const registros = await db.registroDia.findMany({
    where: {
      obraId: marco.obraId,
      enAsistencia: true,
      fecha: { gte: comoFecha(desde), lt: comoFecha(hoy) },
    },
    select: { fecha: true, asignacion: { select: { contratoMarcoId: true } } },
  })
  const suyos = new Set(
    registros.filter((r) => r.asignacion?.contratoMarcoId === marco.id).map((r) => comoTexto(r.fecha)),
  )
  const otros = [...new Set(registros.map((r) => comoTexto(r.fecha)))].filter((dia) => !suyos.has(dia))
  const deTodaLaObra = await Promise.all(
    otros.map(async (dia) => {
      const hojas = await hojasDelDia(marco.obraId, dia)
      return hojas.some((h) => h.marcoId === null || h.marcoId === marco.id) ? [dia] : []
    }),
  )
  return [...suyos, ...deTodaLaObra.flat()]
}

/** Junta lo que vence y las ausencias de la gente habilitada de un contrato marco. */
export async function prepararSituaciones(contexto: Contexto, hoy: string) {
  const { marco } = contexto
  const reglas = reunirMarco(await marcoLeido(marco.id))
  const terminoDato = reglas?.ficha.datos.find((d) => d.campo === 'fecha_termino')
  const termino: FechaCitada | null =
    reglas && terminoDato
      ? {
          fecha: terminoDato.valor,
          documentoId: ('documentoId' in terminoDato && typeof terminoDato.documentoId === 'string'
            ? terminoDato.documentoId
            : reglas.documentoId),
          pagina: terminoDato.pagina,
          texto: terminoDato.texto,
        }
      : null

  const asignaciones = await db.asignacion.findMany({
    where: { contratoMarcoId: marco.id, ingreso: 'aprobado' },
    include: {
      trabajador: true,
      documentos: {
        where: { origen: 'subido', leidoEn: { not: null } },
        orderBy: { creadoEn: 'desc' },
      },
      registrosDia: {
        // Si el contratista dice que vino, no es una ausencia: lo que no calza lo ve el cruce del día.
        where: {
          OR: [{ enAsistencia: true }, { enFicha: true }],
          fecha: { lt: comoFecha(hoy) },
        },
        orderBy: { fecha: 'desc' },
        take: 1,
        select: { fecha: true },
      },
    },
  })
  const datosDe = new Map<string, Record<string, string>>()
  const trabajadores = asignaciones.map((a) => {
    const papeles: (FechaCitada & { papel: string })[] = []
    const vistos = new Set<string>()
    const leidos = a.documentos.flatMap(({ id, lectura }) => {
      const ficha = FichaTrabajador.safeParse(lectura).data
      return ficha ? [{ documentoId: id, ficha }] : []
    })
    const vigente = contratoVigente(leidos)
    const fin = vigente.dato('fecha_termino')
    if (vigente.datos) datosDe.set(a.id, vigente.datos)
    // Cada anexo que trae fecha de término ya prorrogó el contrato una vez.
    const prorrogasPrevias = a.documentos.filter(
      (d) => d.tipo === 'anexo' && FichaTrabajador.safeParse(d.lectura).data?.datos.some((x) => x.campo === 'fecha_termino'),
    ).length
    for (const { documentoId, ficha } of leidos) {
      const acredita = ficha.acredita
      if (acredita?.hasta && !vistos.has(acredita.tipo)) {
        vistos.add(acredita.tipo)
        papeles.push({
          papel: PAPEL[acredita.tipo] ?? acredita.tipo,
          fecha: acredita.hasta,
          documentoId,
          pagina: acredita.pagina,
          texto: acredita.texto || acredita.hasta,
        })
      }
    }
    const original = datosDe.get(a.id)
    return {
      asignacionId: a.id,
      nombre: a.trabajador.nombre,
      contrato: fin && {
        fecha: fin.valor,
        documentoId: fin.cita.documentoId,
        pagina: fin.cita.pagina,
        texto: fin.cita.texto,
      },
      papeles,
      diasMarcados: a.registrosDia.map((r) => comoTexto(r.fecha)),
      prorrogasPrevias,
      inicio: original?.fecha_inicio ?? null,
      porObra: tipoDeContrato(original?.plazo, original?.fecha_termino) === 'obra_faena',
    }
  })

  // Se mira desde la última vez que vino quien lleva más tiempo sin venir: con una ventana fija, una
  // ausencia larga dejaría de verse y el caso se cerraría como si hubiera vuelto.
  const desde = trabajadores.flatMap((t) => t.diasMarcados).sort()[0]
  const dias = desde ? await diasConAsistencia(marco, desde, hoy) : []
  // Un permiso, unas vacaciones o una licencia ya informados no son una ausencia que preguntar.
  const avisadas = await justificadas({ asignacion: { contratoMarcoId: marco.id } })
  const encontradas = situacionesDelParte({
    hoy,
    marco: { termino },
    trabajadores: trabajadores.map((t) => ({ ...t, diasJustificados: diasJustificados(avisadas, t.asignacionId, dias) })),
    diasConAsistencia: dias,
  })
  const situaciones = new Map<string, SituacionDelCaso>()
  for (const s of encontradas) {
    const evidencias: Evidencia[] =
      s.tipo === 'papel_por_vencer'
        ? [cita(s.documento)]
        : s.tipo === 'ausencias_repetidas'
          ? s.dias.map((dia) => ({
              clase: 'ausencia' as const,
              documentoId: null,
              falta: `Marca de asistencia del ${dia}`,
            }))
          : [cita(s.contrato), ...(s.faenaHasta ? [cita(s.faenaHasta)] : [])]
    // Con un límite legal (art. 159 n.º 4 y 5) no se redacta prórroga: el contratista decide con
    // el abogado. POR CONFIRMAR CON EL ABOGADO.
    const sinProrroga = s.tipo === 'contrato_por_vencer' && s.limiteLegal !== null
    situaciones.set(s.clave, {
      ...s,
      ...(sinProrroga ? SIN_PRORROGA : QUE_SE_HACE[s.tipo]),
      evidencias,
      contratoDelTrabajador: datosDe.get(s.asignacionId) ?? null,
    })
  }
  return registrarSituaciones(contexto, hoy, situaciones)
}

/** Deja las situaciones a mano de las herramientas de caso durante esta ejecución. */
export function registrarSituaciones(
  contexto: Contexto,
  hoy: string,
  situaciones: Map<string, SituacionDelCaso>,
): EstadoDelParte {
  const estado: EstadoDelParte = {
    hoy,
    situaciones,
    seguir: new Map(),
    seguidos: new Set(),
    borradores: new Map(),
    abiertos: new Set(),
  }
  estados.set(contexto, estado)
  return estado
}
