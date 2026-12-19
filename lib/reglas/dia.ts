import type { CambioDeDia } from './calendario'
import type { Cita, Evidencia, Hallazgo } from '../tipos'
import { cubreFaena, type Faena } from './faenas'
import { leerHorario } from './jornada'
import { contieneFrase } from './texto'

// El cruce de agente/instrucciones/07-control-diario.md: habilitados, asistencia y ficha del día.

export const REGLAS_DEL_DIA = [
  'no_habilitado',
  'contrato_vencido',
  'observado_en_obra',
  'fuera_de_horario',
  'solo_en_ficha',
  'solo_en_asistencia',
  'otra_faena',
  'no_se_lee',
] as const
export type ReglaDelDia = (typeof REGLAS_DEL_DIA)[number]

/** Marcar hasta 30 minutos antes o después del horario es normal. */
export const TOLERANCIA_EN_MINUTOS = 30

export type Marca = { entrada: string | null; salida: string | null; cita: Cita }

/** Una persona en un día. */
export type Presencia = {
  registroDiaId: string
  nombre: string
  rut: string
  /** null si no marcó. */
  marca: Marca | null
  /** null si el contratista no la declaró. */
  declarada: { faena: string | null } | null
  /** null si nadie la tiene asignada a este contrato marco. */
  contrato: {
    ingresoAprobado: boolean
    apto: boolean
    /** Último día en que su contrato y el contrato marco le permiten trabajar aquí. */
    hasta: string | null
    funcion: Cita | null
  } | null
}

export type HallazgoDelDia = Hallazgo & { regla: ReglaDelDia; registroDiaId: string }
export type PendienteDelDia = {
  regla: ReglaDelDia
  registroDiaId: string
  pregunta: string
  evidencias: Cita[]
}

export type DiaACruzar = {
  fecha: string
  personas: Presencia[]
  /** null mientras la hoja de asistencia no ha llegado. */
  asistenciaId: string | null
  /** Nombres de las filas que no se pudieron usar; vacío si tampoco se lee el nombre. */
  sinLeer: string[]
  /** false mientras el contratista no ha cerrado su ficha. */
  hayFicha: boolean
  horario: Cita | null
  /** Si ese día se acordó trabajar distinto, manda el acuerdo y no el horario de siempre. */
  cambio?: CambioDeDia
  faena: { nombre: string; cita: Cita } | null
  faenas: Faena[]
}

const enMinutos = (hora: string): number | null => {
  const partes = /^(\d{1,2}):(\d{2})/.exec(hora)
  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null
}

/** 0 es lunes. */
const diaDeLaSemana = (fecha: string) => (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7

export function cruzarDia(dia: DiaACruzar): {
  hallazgos: HallazgoDelDia[]
  pendientes: PendienteDelDia[]
} {
  const hallazgos: HallazgoDelDia[] = []
  const pendientes: PendienteDelDia[] = []
  const abierto = dia.horario && leerHorario(dia.horario.texto).dias

  for (const persona of dia.personas) {
    const { registroDiaId, nombre, rut, marca, declarada, contrato } = persona
    const observar = (
      regla: ReglaDelDia,
      gravedad: Hallazgo['gravedad'],
      descripcion: string,
      evidencias: Evidencia[],
      arreglo: Hallazgo['arreglo'] = null,
    ) =>
      hallazgos.push({
        origen: 'codigo',
        regla,
        registroDiaId,
        gravedad,
        descripcion,
        evidencias,
        arreglo,
      })
    const ausencia = (documentoId: string | null, falta: string): Evidencia => ({
      clase: 'ausencia',
      documentoId,
      falta,
    })

    if (marca) {
      const quien = `${nombre}, RUT ${rut}, marcó entrada${marca.entrada ? ` a las ${marca.entrada}` : ''}`
      if (!contrato?.ingresoAprobado) {
        observar(
          'no_habilitado',
          'no_apto',
          contrato
            ? `${quien} y su ingreso no está aprobado.`
            : `${quien} y no está entre los trabajadores de este contratista.`,
          [marca.cita, ausencia(null, 'Ingreso aprobado')],
          {
            tipo: 'pedir_documento',
            resumen: 'Pedir al contratista su contrato y documentos de ingreso hoy.',
            documentoId: null,
          },
        )
      } else if (contrato.hasta && dia.fecha > contrato.hasta) {
        observar(
          'contrato_vencido',
          'no_apto',
          `${quien} y su contrato lo habilitaba solo hasta el ${contrato.hasta}.`,
          [marca.cita],
          { tipo: 'anexo', resumen: 'Revisar con el abogado antes de prorrogar: si siguió trabajando con el contrato vencido y el empleador lo sabía, el plazo fijo pasa a indefinido (art. 159 n.º 4).', documentoId: null },
        )
      } else if (!contrato.apto) {
        observar(
          'observado_en_obra',
          'observado',
          `${quien} y sus papeles tienen observaciones abiertas.`,
          [marca.cita],
        )
      }
      revisarHoras(nombre, marca, observar)
    }

    if (dia.hayFicha && dia.asistenciaId) {
      // Si su fila puede ser una que no se lee, no se afirma que no marcó.
      const quizasMarco = dia.sinLeer.some((n) => n === '' || contieneFrase(nombre, n))
      if (declarada && !marca && !quizasMarco) {
        observar(
          'solo_en_ficha',
          'observado',
          `${nombre} está en la ficha del contratista, pero no marcó asistencia.`,
          [ausencia(dia.asistenciaId, `Marca de ${nombre}`)],
        )
      }
      // A quien no está habilitado ya se le pide regularizar: no se pregunta dos veces.
      if (marca && !declarada && contrato?.ingresoAprobado) {
        observar(
          'solo_en_asistencia',
          'observado',
          `${nombre} marcó asistencia, pero no está en la ficha del contratista.`,
          [marca.cita, ausencia(null, `${nombre} en la ficha del día`)],
        )
      }
    }

    if (declarada?.faena && dia.faena && contrato && !esDeLaFaena(declarada.faena, dia.faena.nombre)) {
      pendientes.push({
        regla: 'otra_faena',
        registroDiaId,
        pregunta: `${nombre} trabajó hoy en «${declarada.faena}». ¿Es parte de la faena «${dia.faena.nombre}»? Si es de otro oficio, observado.`,
        evidencias: [dia.faena.cita, ...(contrato.funcion ? [contrato.funcion] : [])],
      })
    }
  }
  return { hallazgos, pendientes }

  function revisarHoras(
    nombre: string,
    { entrada, salida, cita }: Marca,
    observar: (
      regla: ReglaDelDia,
      gravedad: Hallazgo['gravedad'],
      descripcion: string,
      evidencias: Evidencia[],
    ) => void,
  ) {
    // Si el horario no se pudo interpretar, no hay con qué comparar.
    if (!dia.horario || !abierto?.size) return
    const hoy = horarioDeHoy(abierto.get(diaDeLaSemana(dia.fecha)))
    if (hoy === 'sin_horas') return
    const fuera = (hora: string | null) => {
      const minutos = hora ? enMinutos(hora) : null
      if (minutos === null) return false
      return (
        !hoy ||
        minutos < hoy.desde - TOLERANCIA_EN_MINUTOS ||
        minutos > hoy.hasta + TOLERANCIA_EN_MINUTOS
      )
    }
    const marcas = [
      ...(fuera(entrada) ? [`entrada a las ${entrada}`] : []),
      ...(fuera(salida) ? [`salida a las ${salida}`] : []),
    ]
    if (marcas.length === 0) return
    observar(
      'fuera_de_horario',
      'observado',
      `${nombre} marcó ${marcas.join(' y ')}, fuera del horario de la obra.`,
      [cita, dia.horario],
    )
  }

  /** El horario de ese día con el acuerdo puesto. Sin horas acordadas no hay con qué comparar. */
  function horarioDeHoy(normal: { desde: number; hasta: number } | undefined) {
    if (!dia.cambio) return normal
    if (dia.cambio.que === 'no_se_trabaja') return undefined
    const desde = dia.cambio.desde ? enMinutos(dia.cambio.desde) : (normal?.desde ?? null)
    const hasta = dia.cambio.hasta ? enMinutos(dia.cambio.hasta) : (normal?.hasta ?? null)
    return desde === null || hasta === null ? 'sin_horas' : { desde, hasta }
  }

  function esDeLaFaena(declarada: string, faena: string): boolean {
    return (
      cubreFaena(declarada, faena, dia.faenas) ||
      dia.faenas.some((f) => contieneFrase(faena, f.nombre) && contieneFrase(declarada, f.nombre))
    )
  }
}
