import { esFecha } from './fechas'

// Qué hace el agente cada mañana con los casos que ya tiene. Lo decide el código: el modelo solo
// escribe el mensaje. Al primer plazo vencido se recuerda; al segundo, se escala.

export type CasoExistente = {
  clave: string
  tipo: string
  estado: 'abierto' | 'esperando_aprobacion' | 'esperando_respuesta' | 'escalado' | 'cerrado'
  /** AAAA-MM-DD, o null si no espera nada. */
  plazo: string | null
  /** Si ya se le recordó una vez. */
  recordado: boolean
}

export type PlanDeCasos = {
  /** Situaciones sin caso, o con un caso cuya propuesta se rechazó: el agente vuelve a proponer. */
  abrir: string[]
  seguir: { clave: string; paso: 'recordar' | 'escalar'; motivo: 'sin_respuesta' | 'vencio' }[]
  cerrar: { clave: string; motivo: 'se_resolvio' | 'volvio_a_marcar' }[]
  esperar: string[]
}

/** Los casos que abre el parte. Los demás (una desvinculación, por ejemplo) se siguen por su cuenta. */
const DEL_PARTE = new Set([
  'contrato_por_vencer',
  'termino_de_contrato',
  'papel_por_vencer',
  'ausencias_repetidas',
])

/** La fecha de lo que vence, que va al final de la clave. */
function fechaDeLaClave(clave: string): string | null {
  const ultima = clave.split(':').at(-1) ?? ''
  return esFecha(ultima) ? ultima : null
}

export function planDeCasos({
  hoy,
  situaciones,
  casos,
}: {
  hoy: string
  situaciones: string[]
  casos: CasoExistente[]
}): PlanDeCasos {
  const plan: PlanDeCasos = { abrir: [], seguir: [], cerrar: [], esperar: [] }
  const porClave = new Map(casos.map((c) => [c.clave, c]))
  const paso = (c: CasoExistente) => (c.recordado ? 'escalar' : 'recordar')

  for (const clave of situaciones) {
    const caso = porClave.get(clave)
    if (!caso || caso.estado === 'abierto') plan.abrir.push(clave)
    else if (caso.estado === 'cerrado') continue
    else if (caso.estado !== 'escalado' && caso.plazo !== null && caso.plazo <= hoy) {
      plan.seguir.push({ clave, paso: paso(caso), motivo: 'sin_respuesta' })
    } else plan.esperar.push(clave)
  }

  const vistas = new Set(situaciones)
  for (const caso of casos) {
    if (vistas.has(caso.clave) || caso.estado === 'cerrado' || !DEL_PARTE.has(caso.tipo)) continue
    if (caso.tipo === 'ausencias_repetidas') {
      plan.cerrar.push({ clave: caso.clave, motivo: 'volvio_a_marcar' })
      continue
    }
    const fecha = fechaDeLaClave(caso.clave)
    // Ya no aparece y todavía no vencía: llegó el papel o el anexo que lo cambia.
    if (fecha === null || fecha >= hoy) plan.cerrar.push({ clave: caso.clave, motivo: 'se_resolvio' })
    // Venció sin resolverse: no se espera más, se escala.
    else if (caso.estado === 'escalado') plan.esperar.push(caso.clave)
    else plan.seguir.push({ clave: caso.clave, paso: 'escalar', motivo: 'vencio' })
  }
  return plan
}
