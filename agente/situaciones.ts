import { db } from '../lib/db'
import {
  HORIZONTE_DEL_PARTE,
  reunirMarco,
  situacionesDelParte,
  sumarDias,
  type FechaCitada,
  type Situacion,
} from '../lib/reglas'
import { FichaTrabajador, type Evidencia } from '../lib/tipos'
import type { Contexto } from './contexto'
import { comoFecha } from './dia'
import { marcoLeido } from './lecturas'

// Lo que el código encontró para el parte, y lo que el agente va haciendo con cada situación en
// esta ejecución. Vive aparte del contexto general para no cambiar las demás corridas.

export type SituacionDelCaso = Situacion & {
  evidencias: Evidencia[]
  /** Los datos del contrato del trabajador, para redactar el anexo o la carta sin inventar. */
  contratoDelTrabajador: Record<string, string> | null
}

type EstadoDelParte = {
  hoy: string
  situaciones: Map<string, SituacionDelCaso>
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

  const desde = sumarDias(hoy, -HORIZONTE_DEL_PARTE)
  const asignaciones = await db.asignacion.findMany({
    where: { contratoMarcoId: marco.id, ingreso: 'aprobado' },
    include: {
      trabajador: true,
      documentos: {
        where: { origen: 'subido', leidoEn: { not: null } },
        orderBy: { creadoEn: 'desc' },
      },
      registrosDia: {
        where: { enAsistencia: true, fecha: { gte: comoFecha(desde), lt: comoFecha(hoy) } },
        select: { fecha: true },
      },
    },
  })
  const dias = await db.registroDia.findMany({
    where: {
      obraId: marco.obraId,
      enAsistencia: true,
      fecha: { gte: comoFecha(desde), lt: comoFecha(hoy) },
    },
    distinct: ['fecha'],
    select: { fecha: true },
  })
  const comoTexto = (d: Date) => d.toISOString().slice(0, 10)

  const datosDe = new Map<string, Record<string, string>>()
  const trabajadores = asignaciones.map((a) => {
    let contrato: FechaCitada | null = null
    const papeles: (FechaCitada & { papel: string })[] = []
    const vistos = new Set<string>()
    // Del más nuevo al más antiguo: un anexo que prorroga reemplaza al contrato.
    for (const documento of a.documentos) {
      const ficha = FichaTrabajador.safeParse(documento.lectura).data
      if (!ficha) continue
      const fin = ficha.datos.find((d) => d.campo === 'fecha_termino')
      if (!contrato && fin && (documento.tipo === 'contrato_trabajo' || documento.tipo === 'anexo')) {
        contrato = { fecha: fin.valor, documentoId: documento.id, pagina: fin.pagina, texto: fin.texto }
      }
      if (documento.tipo === 'contrato_trabajo' && !datosDe.has(a.id)) {
        datosDe.set(a.id, Object.fromEntries(ficha.datos.map((d) => [d.campo, d.valor])))
      }
      const acredita = ficha.acredita
      if (acredita?.hasta && !vistos.has(acredita.tipo)) {
        vistos.add(acredita.tipo)
        papeles.push({
          papel: PAPEL[acredita.tipo] ?? acredita.tipo,
          fecha: acredita.hasta,
          documentoId: documento.id,
          pagina: acredita.pagina,
          texto: acredita.texto || acredita.hasta,
        })
      }
    }
    return {
      asignacionId: a.id,
      nombre: a.trabajador.nombre,
      contrato,
      papeles,
      diasMarcados: a.registrosDia.map((r) => comoTexto(r.fecha)),
    }
  })

  const encontradas = situacionesDelParte({
    hoy,
    marco: { termino },
    trabajadores,
    diasConAsistencia: dias.map((d) => comoTexto(d.fecha)),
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
    situaciones.set(s.clave, {
      ...s,
      evidencias,
      contratoDelTrabajador: datosDe.get(s.asignacionId) ?? null,
    })
  }
  const estado: EstadoDelParte = { hoy, situaciones, borradores: new Map(), abiertos: new Set() }
  estados.set(contexto, estado)
  return estado
}
