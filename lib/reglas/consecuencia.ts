import { sumarDias } from './calendario'
import { fechaConAno } from './fechas'
import { pesos } from './mes'

// El orden del día lo pone el código, por lo que pasa si nadie actúa: primero quien mañana no
// puede entrar a la obra, después la plata retenida, después el resto por fecha. Cada caso lleva
// una frase con el porqué; no hay puntajes que alguien tenga que interpretar.

export type GrupoDelDia = 'no_entra' | 'plata' | 'resto'

export type CasoDelDia = {
  id: string
  tipo: string
  clave: string
  estado: string
  /** El trabajador del caso, si lo tiene. */
  nombre: string | null
  contratista: string | null
  /** AAAA-MM-DD: hasta cuándo espera el agente una respuesta. */
  plazo: string | null
  abiertoEn: string
  /** Una retención pendiente o aplicada que toca a este mismo caso. */
  retencion: { monto: number; estado: 'pendiente' | 'aprobada' } | null
}

export type LugarDelDia = { id: string; orden: number; grupo: GrupoDelDia; porQueAhora: string }

// Los que, si nadie actúa, dejan a alguien sin poder entrar a la obra.
const IMPIDEN_ENTRAR = new Set(['contrato_por_vencer', 'papel_por_vencer', 'meta_pendiente'])

/**
 * La fecha en que pasa lo que el caso anuncia. Para contratos y papeles es el último día que valen
 * (viene en la clave); para una meta, el día en que la persona tiene que entrar (el plazo).
 */
export function fechaDelCaso(caso: Pick<CasoDelDia, 'tipo' | 'clave' | 'plazo'>): string | null {
  if (['contrato_por_vencer', 'termino_de_contrato', 'papel_por_vencer', 'desvinculacion'].includes(caso.tipo)) {
    return caso.clave.match(/(\d{4}-\d{2}-\d{2})$/)?.[1] ?? caso.plazo
  }
  return caso.plazo
}

function grupoDe(caso: CasoDelDia, hoy: string): GrupoDelDia {
  // La portería ya lo dejó afuera: mientras el caso siga abierto, mañana tampoco entra.
  if (caso.tipo === 'ingreso_impedido') return 'no_entra'
  const fecha = fechaDelCaso(caso)
  if (fecha && IMPIDEN_ENTRAR.has(caso.tipo)) {
    // Un contrato o papel que vale hasta hoy deja fuera mañana; una meta, el mismo día que vence.
    const sinEntrar = caso.tipo === 'meta_pendiente' ? fecha : sumarDias(fecha, 1)
    if (sinEntrar <= sumarDias(hoy, 1)) return 'no_entra'
  }
  return caso.retencion ? 'plata' : 'resto'
}

const UN_DIA = 86_400_000
const diasHasta = (hoy: string, fecha: string) =>
  Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / UN_DIA)

function cuando(hoy: string, fecha: string): string {
  const dias = diasHasta(hoy, fecha)
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'mañana'
  return dias > 1 ? `en ${dias} días` : `el ${fechaConAno(fecha)}`
}

// El porqué va junto al título del caso, que ya dice quién y qué vence: aquí va solo lo que pasa.
function porQue(caso: CasoDelDia, grupo: GrupoDelDia, hoy: string): string {
  const fecha = fechaDelCaso(caso)
  const papel = caso.tipo === 'papel_por_vencer'
  if (caso.tipo === 'ingreso_impedido') return 'Ya no pudo entrar a la obra: mañana tampoco entra si nadie lo resuelve.'
  if (grupo === 'no_entra' && fecha) {
    if (caso.tipo === 'meta_pendiente') return `Tiene que entrar ${cuando(hoy, fecha)} y todavía le falta algo.`
    const falta = papel ? 'llegue el papel nuevo' : 'se firme la prórroga'
    return fecha < hoy
      ? `Venció el ${fechaConAno(fecha)}: no puede entrar hasta que ${falta}.`
      : `Vence hoy: mañana no puede entrar si no ${papel ? 'llega el papel nuevo' : 'se firma la prórroga'}.`
  }
  if (grupo === 'plata' && caso.retencion) {
    const a = caso.contratista ? ` a ${caso.contratista}` : ''
    return caso.retencion.estado === 'aprobada'
      ? `Toca ${pesos(caso.retencion.monto)} retenidos${a}.`
      : `Toca una retención de ${pesos(caso.retencion.monto)}${a} que espera decisión.`
  }
  if (fecha && fecha >= hoy) {
    const en = cuando(hoy, fecha)
    if (caso.tipo === 'contrato_por_vencer' || papel) {
      return en === 'mañana'
        ? `Vence mañana: puede entrar mañana, pero pasado mañana necesita ${papel ? 'el papel nuevo' : 'la prórroga firmada'}.`
        : `Vence ${en}: mañana puede entrar igual.`
    }
    if (caso.tipo === 'termino_de_contrato') return `Termina ${en}: mañana puede entrar igual.`
    if (caso.tipo === 'meta_pendiente') return `Tiene que entrar ${en}: hay días para resolverlo.`
    return `No impide entrar a nadie mañana ni hay plata retenida. El próximo paso es ${en}.`
  }
  return 'No impide entrar a nadie mañana ni hay plata retenida.'
}

/** Los casos abiertos en el orden del día, del 1 en adelante, cada uno con su porqué. */
export function ordenarPorConsecuencia(hoy: string, casos: CasoDelDia[]): LugarDelDia[] {
  const PRIMERO: Record<GrupoDelDia, number> = { no_entra: 0, plata: 1, resto: 2 }
  const conGrupo = casos.map((caso) => ({ caso, grupo: grupoDe(caso, hoy), fecha: fechaDelCaso(caso) }))
  conGrupo.sort(
    (a, b) =>
      PRIMERO[a.grupo] - PRIMERO[b.grupo] ||
      (a.grupo === 'plata' ? (b.caso.retencion?.monto ?? 0) - (a.caso.retencion?.monto ?? 0) : 0) ||
      (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999') ||
      // A igual fecha, primero lo que ya tiene una propuesta lista para decidir.
      Number(b.caso.estado === 'esperando_aprobacion') - Number(a.caso.estado === 'esperando_aprobacion') ||
      a.caso.abiertoEn.localeCompare(b.caso.abiertoEn),
  )
  return conGrupo.map(({ caso, grupo }, i) => ({
    id: caso.id,
    orden: i + 1,
    grupo,
    porQueAhora: porQue(caso, grupo, hoy),
  }))
}
