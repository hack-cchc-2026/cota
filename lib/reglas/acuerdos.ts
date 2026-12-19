import { z } from 'zod'
import { esFeriado, sumarDias } from './calendario'
import { fechaLarga } from './fechas'
import { horasSemanales, leerHorario } from './jornada'

// Lo que se puede comprobar de un acuerdo sobre días sin opinar: fechas, día de la semana, horario
// de la obra y horas de la semana. El modelo entiende el mensaje; el código saca las cuentas.

/** La marca de un criterio que la constructora le dio al agente para todas sus obras. */
export const REGLA_DE_LA_EMPRESA = 'regla_de_la_empresa'

export const ReglasDeJornada = z.object({
  horas_semanales_maximas: z.number(),
  horas_diarias_maximas: z.number(),
  puntos: z.array(
    z.object({ clave: z.string(), texto: z.string(), fundamento: z.string(), por_confirmar: z.boolean() }),
  ),
})
export type ReglasDeJornada = z.infer<typeof ReglasDeJornada>

export type DiaDelAcuerdo = {
  /** AAAA-MM-DD */
  fecha: string
  que: 'no_se_trabaja' | 'jornada_corta' | 'se_recupera'
  /** Horas que se trabajan ese día, si el acuerdo lo dice. */
  horas: number | null
}

export type PuntoDelAcuerdo = {
  clave: string
  texto: string
  fundamento: string
  porConfirmar: boolean
  /** Lo que el código vio en este acuerdo, con números: «la semana llega a 45 horas». */
  detalle: string | null
}

const diaDeLaSemana = (fecha: string) => (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7
const lunesDe = (fecha: string) => sumarDias(fecha, -diaDeLaSemana(fecha))
const redondear = (horas: number) => Math.round(horas * 10) / 10

export function revisarDiasDelAcuerdo({
  hoy,
  dias,
  horarioObra,
  colacionMinutos = 0,
  reglas,
}: {
  hoy: string
  dias: DiaDelAcuerdo[]
  /** El horario de la obra tal como lo dice el contrato marco, o null si no se leyó. */
  horarioObra: string | null
  /** La colación diaria que no se cuenta como jornada, si el contrato marco la dice. */
  colacionMinutos?: number
  reglas: ReglasDeJornada
}): { puntos: PuntoDelAcuerdo[]; horasPorRecuperar: number | null } {
  const vistos = new Map<string, string | null>()
  const marcar = (clave: string, detalle: string | null = null) => {
    if (!vistos.has(clave) || detalle) vistos.set(clave, detalle)
  }
  const horario = horarioObra ? leerHorario(horarioObra) : null
  const horasDelDia = (fecha: string): number | null => {
    const tramo = horario?.dias.get(diaDeLaSemana(fecha))
    return tramo ? (tramo.hasta - tramo.desde - colacionMinutos) / 60 : null
  }

  if (dias.length > 0) {
    marcar('no_cambia_contratos')
    marcar('avisar_a_los_trabajadores')
  }
  for (const d of dias) {
    if (d.fecha < hoy) marcar('fecha_pasada', `${fechaLarga(d.fecha)} ya pasó.`)
  }

  let perdidas: number | null = 0
  for (const d of dias) {
    if (d.que === 'se_recupera' || perdidas === null) continue
    const normal = horasDelDia(d.fecha)
    if (normal === null) perdidas = null
    else perdidas += d.que === 'no_se_trabaja' ? normal : Math.max(0, normal - (d.horas ?? normal))
  }

  const recuperos = dias.filter((d) => d.que === 'se_recupera')
  for (const d of recuperos) {
    marcar('recuperar_no_es_permiso')
    if (diaDeLaSemana(d.fecha) === 6 || esFeriado(d.fecha)) {
      marcar('domingo_o_feriado', `${fechaLarga(d.fecha)} es ${diaDeLaSemana(d.fecha) === 6 ? 'domingo' : 'feriado'}.`)
    }
    if (horario && !horario.dias.has(diaDeLaSemana(d.fecha))) {
      marcar('fuera_del_horario_de_la_obra', `El horario de la obra en el contrato marco es «${horarioObra}»: el ${fechaLarga(d.fecha)} no está.`)
    }
    const horas = d.horas ?? (perdidas !== null && recuperos.length === 1 ? perdidas : null)
    if (horas === null) continue
    if (horas > reglas.horas_diarias_maximas) {
      marcar('sobre_jornada_diaria', `Recuperar ${redondear(horas)} horas el ${fechaLarga(d.fecha)} pasa de ${reglas.horas_diarias_maximas} horas.`)
    }
    if (!horario) continue
    // La semana del día que se recupera: sus días normales, menos lo que se dejó de trabajar en
    // esa misma semana, más lo recuperado.
    const lunes = lunesDe(d.fecha)
    let semana = 0
    for (let i = 0; i < 7; i++) {
      const fecha = sumarDias(lunes, i)
      if (esFeriado(fecha)) continue
      const enAcuerdo = dias.find((x) => x.fecha === fecha)
      const normal = horasDelDia(fecha) ?? 0
      if (!enAcuerdo) semana += normal
      else if (enAcuerdo.que === 'jornada_corta') semana += enAcuerdo.horas ?? normal
      else if (enAcuerdo.que === 'se_recupera') semana += horas
    }
    if (semana > reglas.horas_semanales_maximas) {
      marcar(
        'sobre_jornada_semanal',
        `Con el horario de la obra, la semana del ${fechaLarga(lunes)} suma ${redondear(semana - horas)} horas, y con las ${redondear(horas)} que se recuperan el ${fechaLarga(d.fecha)} llega a ${redondear(semana)}. El máximo semanal es ${reglas.horas_semanales_maximas}.`,
      )
    }
  }

  const puntos = reglas.puntos.flatMap((p) =>
    vistos.has(p.clave)
      ? [{ clave: p.clave, texto: p.texto, fundamento: p.fundamento, porConfirmar: p.por_confirmar, detalle: vistos.get(p.clave) ?? null }]
      : [],
  )
  return { puntos, horasPorRecuperar: perdidas === null ? null : redondear(perdidas) }
}
