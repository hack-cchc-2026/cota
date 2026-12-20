import { estimarMontoEnRiesgo, type Porcentajes } from '../riesgo/calculo'
import type { Cita, Evidencia, FichaMensual, FilaMensual, Hallazgo } from '../tipos'
import { siguienteHabil } from './calendario'
import { esFecha } from './fechas'
import { formatearRut } from './rut'
import { contieneFrase, normalizar } from './texto'

// El cruce de agente/instrucciones/08-control-mensual.md: días trabajados contra días cotizados.

export const REGLAS_DEL_MES = [
  'falta_f30_1',
  'falta_planilla',
  'papel_no_corresponde',
  'sin_asistencia',
  'sin_cotizar',
  'dias_sin_cotizar',
  'dias_sin_pagar',
  'falta_en_f30_1',
  'cotizado_sin_asistencia',
  'declara_deuda',
  'fila_no_se_lee',
] as const
export type ReglaDelMes = (typeof REGLAS_DEL_MES)[number]

/** Los papeles de un mes se entregan hasta el día 10 del siguiente. */
export const DIA_LIMITE = 10

type Persona = { nombre: string; rut: string }

/** Alguien que marcó asistencia en el mes. */
export type Trabajado = {
  /** null si no está asignado a este contrato marco. */
  asignacionId: string | null
  nombre: string
  rut: string
  dias: number
  /** Sueldo mensual del contrato de trabajo. Solo sirve para estimar la retención. */
  sueldo?: number | null
}

export type MesACruzar = {
  /** AAAA-MM. */
  periodo: string
  contratista: { nombre: string; rut: string }
  obra: string
  trabajados: Trabajado[]
  /** Quienes no vinieron en todo el mes y lo tienen justificado: que estén cotizados no extraña. */
  ausentes?: Persona[]
  papeles: { documentoId: string; ficha: FichaMensual }[]
  /**
   * Los porcentajes de contenido/obra/monto-en-riesgo.json, los mismos del monto en riesgo de la
   * obra. Sin ellos no se estima el monto de los días sin cotizar.
   */
  porcentajes?: Porcentajes
}

export type HallazgoDelMes = Hallazgo & { regla: ReglaDelMes; asignacionId: string | null }
export type CierreDeTrabajador = Trabajado & {
  diasCotizados: number | null
  diasPagados: number | null
  montoPagado: number | null
}
export type Retencion = {
  /** null si los papeles no traen montos con qué calcularlo. */
  monto: number | null
  /** Quienes tienen días sin cotizar, y si su contrato trae el sueldo con qué estimarlos. */
  detalle: { nombre: string; dias: number; conSueldo: boolean }[]
  /** La estimación de los días sin cotizar, con la misma cuenta del monto en riesgo. */
  estimado: { monto: number; porcentajes: Porcentajes } | null
  /** Lo que el propio F30-1 declara pendiente. `monto` es null si no dice cuánto. */
  deudas: { monto: number | null; texto: string }[]
}

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** «2026-11» como «noviembre de 2026». */
export function nombreDelMes(periodo: string): string {
  const [ano, mes] = periodo.split('-')
  return `${MESES[Number(mes) - 1]} de ${ano}`
}

/** El mes anterior al de una fecha: el que se cierra ese día. */
export function mesAnterior(fecha: string): string {
  const [ano, mes] = fecha.split('-').map(Number)
  return new Date(Date.UTC(ano!, mes! - 2, 1)).toISOString().slice(0, 7)
}

/** Desde cuándo se recuerdan los papeles de un mes: el día 5 siguiente, o el primer hábil después. */
export function recordarMesDesde(periodo: string): string {
  return siguienteHabil(`${limiteDelMes(periodo).slice(0, 8)}05`)
}

/** Último día para entregar los papeles de un mes. */
export function limiteDelMes(periodo: string): string {
  const [ano, mes] = periodo.split('-').map(Number)
  return new Date(Date.UTC(ano!, mes!, DIA_LIMITE)).toISOString().slice(0, 10)
}

const numero = (texto: string) => (/^\d+$/.test(texto) ? Number(texto) : null)
const seNombran = (a: string, b: string) => contieneFrase(a, b) || contieneFrase(b, a)

type Fila = FilaMensual & { documentoId: string }

export function cruzarMes(mes: MesACruzar): {
  cierres: CierreDeTrabajador[]
  hallazgos: HallazgoDelMes[]
  retencion: Retencion | null
} {
  const hallazgos: HallazgoDelMes[] = []
  const deQueMes = nombreDelMes(mes.periodo)
  const observar = (
    regla: ReglaDelMes,
    descripcion: string,
    evidencias: Evidencia[],
    pedir: string | null,
    asignacionId: string | null = null,
  ) =>
    hallazgos.push({
      origen: 'codigo',
      regla,
      asignacionId,
      gravedad: 'observado',
      descripcion,
      evidencias,
      arreglo: pedir ? { tipo: 'pedir_documento', resumen: pedir, documentoId: null } : null,
    })
  const ausencia = (documentoId: string | null, falta: string): Evidencia => ({
    clase: 'ausencia',
    documentoId,
    falta,
  })
  const citar = (documentoId: string, { pagina, texto }: { pagina: number; texto: string }): Cita => ({
    clase: 'cita',
    documentoId,
    pagina,
    texto,
  })

  const revisados = mes.papeles.map((papel) => ({ ...papel, problema: noCorresponde(papel.ficha) }))
  const buenos = (clase: FichaMensual['clase']) =>
    revisados.filter((p) => p.ficha.clase === clase && !p.problema)

  for (const [clase, regla, nombre] of [
    ['f30_1', 'falta_f30_1', 'el certificado F30-1'],
    ['planilla_cotizaciones', 'falta_planilla', 'la planilla de cotizaciones'],
  ] as const) {
    if (buenos(clase).length > 0) continue
    // Un papel equivocado ya dice qué falta; si después llega el bueno, deja de importar.
    const malos = revisados.filter((p) => p.ficha.clase === clase)
    for (const { documentoId, ficha, problema } of malos) {
      observar(
        'papel_no_corresponde',
        `Llegó ${nombre}, pero ${problema}.`,
        [citar(documentoId, ficha.encabezado)],
        `Pedir ${nombre} de ${deQueMes} para esta obra.`,
      )
    }
    if (malos.length === 0) {
      observar(
        regla,
        `Falta ${nombre} de ${deQueMes}.`,
        [ausencia(null, `${nombre[0]!.toUpperCase()}${nombre.slice(1)} de ${deQueMes}`)],
        `Pedir ${nombre} de ${deQueMes}.`,
      )
    }
  }

  const f30 = buenos('f30_1')
  // Vale el último que llegó: si la deuda se pagó, el certificado nuevo ya no la declara.
  const vigente = f30.at(-1)
  const deudas = (vigente?.ficha.deudas ?? [])
    .map((d) => ({ ...d, valor: numero(d.monto) }))
    // Una deuda de $0 es una forma de decir que no hay.
    .filter((d) => d.valor !== 0)
  for (const { valor, ...deuda } of deudas) {
    observar(
      'declara_deuda',
      `El F30-1 de ${deQueMes} declara una deuda o un reclamo pendiente${valor !== null ? ` por ${pesos(valor)}` : ''}.`,
      [citar(vigente!.documentoId, deuda)],
      'Pedir que regularice la deuda y suba un F30-1 nuevo que ya no la declare.',
    )
  }

  const planillas = buenos('planilla_cotizaciones')
  const pagos = buenos('planilla_pago')
  const filasDe = (papeles: typeof revisados): Fila[] =>
    papeles.flatMap(({ documentoId, ficha }) => ficha.filas.map((f) => ({ ...f, documentoId })))
  const cotizadas = filasDe(planillas)
  const pagadas = filasDe(pagos)
  const enF30 = filasDe(f30)

  // Una planilla sin los días tampoco sirve para comparar: no puede pasar por cuadrada.
  const faltaLeer = (f: Fila) =>
    (['nombre', 'rut', 'dias'] as const).filter(
      (campo) => f.ilegibles.includes(campo) || (campo === 'dias' && numero(f.dias) === null),
    )
  const dudosas = [...cotizadas, ...pagadas].filter((f) => faltaLeer(f).length > 0)
  for (const fila of dudosas) {
    observar(
      'fila_no_se_lee',
      `En la planilla no se distingue ${faltaLeer(fila).map((c) => NOMBRE_DE_CAMPO[c]).join(' ni ')} de ${fila.nombre || 'una persona'}.`,
      [citar(fila.documentoId, fila)],
      'Pedir la planilla de nuevo, más clara.',
    )
  }

  const estabaAusente = (fila: Fila) => (mes.ausentes ?? []).some((p) => esLaFila(fila, p))
  // Si toda su gente estaba con ausencia justificada, no falta ninguna hoja. Mientras no llega la planilla
  // se toma por buena la ausencia: si después aparece alguien más, ahí se dice.
  const nadieTeniaQueVenir = (mes.ausentes ?? []).length > 0 && cotizadas.every(estabaAusente)
  if (mes.trabajados.length === 0 && !nadieTeniaQueVenir) {
    observar(
      'sin_asistencia',
      `No hay asistencia cargada de ${deQueMes} para este contratista: no hay con qué comparar las planillas.`,
      [ausencia(null, `Asistencia de ${deQueMes}`)],
      null,
    )
  }

  const cierres = mes.trabajados.map((persona): CierreDeTrabajador => {
    const { asignacionId, nombre, dias } = persona
    const cotizado = laMayor(cotizadas, persona)
    const pagado = laMayor(pagadas, persona)
    const diasCotizados = cotizado && numero(cotizado.dias)
    const diasPagados = pagado && numero(pagado.dias)
    const planilla = planillas[0]
    // Si su fila puede ser una que no se lee, no se afirma que falta.
    const quizasEsta = dudosas.some((f) => !f.nombre || mismoNombre(nombre, f.nombre))

    if (planilla && !cotizado && !quizasEsta) {
      observar(
        'sin_cotizar',
        `${nombre} trabajó ${enDias(dias)} en ${deQueMes} y no aparece en la planilla de cotizaciones.`,
        [ausencia(planilla.documentoId, `${nombre} en la planilla de cotizaciones`)],
        'Pedir la planilla corregida.',
        asignacionId,
      )
    } else if (cotizado && diasCotizados !== null && diasCotizados < dias) {
      observar(
        'dias_sin_cotizar',
        `${nombre} trabajó ${enDias(dias)} en ${deQueMes} y aparece con ${diasCotizados} cotizados.`,
        [citar(cotizado.documentoId, cotizado)],
        'Pedir la planilla corregida.',
        asignacionId,
      )
    }
    if (pagado && diasPagados !== null && diasPagados < dias) {
      observar(
        'dias_sin_pagar',
        `${nombre} trabajó ${enDias(dias)} en ${deQueMes} y en la planilla de pago aparece con ${diasPagados}.`,
        [citar(pagado.documentoId, pagado)],
        'Pedir que aclare la diferencia o corrija la planilla de pago.',
        asignacionId,
      )
    }
    // El F30-1 puede traer solo totales. Si nombra a la gente, tiene que nombrarla a toda.
    if (enF30.length > 0 && !enF30.some((f) => esLaFila(f, persona) || f.ilegibles.length > 0)) {
      observar(
        'falta_en_f30_1',
        `${nombre} trabajó en ${deQueMes} y no aparece en el F30-1.`,
        [ausencia(f30[0]!.documentoId, `${nombre} en el F30-1`)],
        'Pedir el F30-1 corregido.',
        asignacionId,
      )
    }
    return {
      ...persona,
      diasCotizados: planilla && !cotizado && !quizasEsta ? 0 : diasCotizados,
      diasPagados,
      montoPagado: pagado && numero(pagado.monto),
    }
  })

  if (mes.trabajados.length > 0) {
    const yaDichos = new Set<string>()
    for (const fila of cotizadas) {
      const clave = formatearRut(fila.rut) ?? normalizar(fila.nombre)
      if (fila.ilegibles.length > 0 || yaDichos.has(clave)) continue
      if (mes.trabajados.some((p) => esLaFila(fila, p)) || estabaAusente(fila)) continue
      yaDichos.add(clave)
      observar(
        'cotizado_sin_asistencia',
        `${fila.nombre} aparece en la planilla de cotizaciones, pero no marcó asistencia en esta obra en ${deQueMes}.`,
        [citar(fila.documentoId, fila)],
        'Preguntar si trabajó en otra obra.',
      )
    }
  }

  return {
    cierres: cierres.map(({ sueldo: _, ...cierre }) => cierre),
    hallazgos,
    retencion: calcularRetencion(),
  }

  function noCorresponde({ clase, periodo, empresa, empresaRut, obra }: FichaMensual): string | null {
    const [suyo, leido] = [formatearRut(mes.contratista.rut), formatearRut(empresaRut)]
    const esOtra = suyo && leido ? suyo !== leido : empresa && !seNombran(mes.contratista.nombre, empresa)
    if (esOtra) return `es de otra empresa (${empresa || empresaRut})`
    if (!periodo) return 'no dice de qué mes es'
    if (periodo !== mes.periodo) return `no es de ${deQueMes}: dice ${periodo}`
    // Una planilla puede cubrir a toda la empresa; el F30-1 se emite para una obra.
    if (clase === 'f30_1' && !obra) return 'no dice para qué obra se emitió'
    if (clase === 'f30_1' && !seNombran(mes.obra, obra)) return `es de otra obra (${obra})`
    return null
  }

  /**
   * Lo que cubriría cotizar los días que faltan, con la misma cuenta del monto en riesgo de la obra
   * (lib/riesgo/calculo.ts): el sueldo del contrato dividido en los días del mes, por los días sin
   * cotizar, por los porcentajes de cotización. Es una estimación y así se dice. Si además el F30-1
   * declara una deuda, no se suman: puede ser por esos mismos días. Se propone la mayor de las dos.
   */
  function calcularRetencion(): Retencion | null {
    const conDeuda = cierres.filter((c) => c.diasCotizados !== null && c.diasCotizados < c.dias)
    const detalle = conDeuda.map((c) => ({
      nombre: c.nombre,
      dias: c.dias - c.diasCotizados!,
      conSueldo: Boolean(c.sueldo),
    }))
    // Si nadie tenía que venir no hay trabajo de ese mes que pagar: faltar un papel no da para retener.
    const incompletos = !nadieTeniaQueVenir && hallazgos.some((h) => IMPIDEN_EL_PAGO.has(h.regla))
    const declaradas = deudas.map(({ valor, texto }) => ({ monto: valor, texto }))
    if (detalle.length === 0 && declaradas.length === 0) {
      return incompletos ? { monto: null, detalle, estimado: null, deudas: declaradas } : null
    }
    const calculo =
      mes.porcentajes && detalle.some((d) => d.conSueldo)
        ? estimarMontoEnRiesgo(
            conDeuda.map((c) => ({ sueldo: c.sueldo ?? null, diasTrabajados: c.dias, diasCotizados: c.diasCotizados })),
            mes.porcentajes,
          )
        : null
    const estimado = calculo && mes.porcentajes ? { monto: calculo.monto, porcentajes: mes.porcentajes } : null
    const sinMonto = (detalle.length > 0 && !estimado) || declaradas.some((d) => d.monto === null)
    const porDeuda = declaradas.reduce((total, d) => total + (d.monto ?? 0), 0)
    return {
      monto: sinMonto ? null : Math.max(estimado?.monto ?? 0, porDeuda),
      detalle,
      estimado,
      deudas: declaradas,
    }
  }
}

// Sin estos papeles el estado de pago no se tramita, aunque no haya diferencias que calcular.
const IMPIDEN_EL_PAGO = new Set<ReglaDelMes>([
  'falta_f30_1',
  'falta_planilla',
  'papel_no_corresponde',
  'falta_en_f30_1',
])

const NOMBRE_DE_CAMPO = { nombre: 'el nombre', rut: 'el RUT', dias: 'los días' }

const enDias = (dias: number) => (dias === 1 ? '1 día' : `${dias} días`)

export const pesos = (monto: number) => `$${String(monto).replace(/\B(?=(\d{3})+$)/g, '.')}`

/** Al contratista no se le escriben montos: la cifra de su deuda ya está en su certificado. */
export const sinMontos = (texto: string) => texto.replace(/ por \$[\d.]*\d/g, '')

/** Sin mirar el orden: las planillas suelen poner primero los apellidos. */
function mismoNombre(a: string, b: string): boolean {
  const [corto, largo] = [a, b]
    .map((nombre) => normalizar(nombre).split(/[^\p{L}]+/u).filter(Boolean))
    .sort((x, y) => x.length - y.length)
  return corto!.length >= 2 && corto!.every((palabra) => largo!.includes(palabra))
}

/** Por RUT. Si la planilla no lo trae, por nombre. */
function esLaFila(fila: FilaMensual, { nombre, rut }: Persona): boolean {
  const leido = formatearRut(fila.rut)
  const suyo = formatearRut(rut)
  if (leido && suyo) return leido === suyo
  return fila.rut === '' && mismoNombre(nombre, fila.nombre)
}

/** Alguien puede estar en varias planillas, una por institución: vale la que cubre más días. */
function laMayor(filas: Fila[], persona: Trabajado): Fila | null {
  const suyas = filas.filter((f) => !f.ilegibles.includes('dias') && esLaFila(f, persona))
  return suyas.sort((a, b) => (numero(b.dias) ?? -1) - (numero(a.dias) ?? -1))[0] ?? null
}

/** «21 de diciembre de 2026» como AAAA-MM-DD, o null si no es una fecha que exista. */
export function fechaEscrita(texto: string): string | null {
  const [, dia, mes, ano] = /^(\d{1,2}) de ([a-z]+) de (\d{4})$/i.exec(texto.trim()) ?? []
  const numero = MESES.indexOf((mes ?? '').toLowerCase()) + 1
  if (!dia || numero === 0) return null
  const fecha = `${ano}-${String(numero).padStart(2, '0')}-${dia.padStart(2, '0')}`
  return esFecha(fecha) ? fecha : null
}
