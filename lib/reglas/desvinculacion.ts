import { z } from 'zod'
import { tramo } from './ausencia'
import { sumarDias } from './calendario'
import { normalizar } from './texto'

// La revisión previa a una desvinculación. El código dice qué ve y qué no puede ver; nunca dice
// que algo «es legal». Las reglas vienen de contenido/legal/desvinculacion.json y están por
// confirmar: se presentan como riesgos a revisar.

export const TipoDeContrato = z.enum(['plazo_fijo', 'obra_faena', 'indefinido'])
export type TipoDeContrato = z.infer<typeof TipoDeContrato>

export const ReglasDeDesvinculacion = z.object({
  causales: z.array(
    z.object({
      clave: z.string(),
      nombre: z.string(),
      articulo: z.string(),
      contratos: z.array(TipoDeContrato),
      la_fecha_es_la_del_contrato: z.boolean().optional(),
      exige_que_la_faena_termine: z.boolean().optional(),
      aviso_dias_antes: z.number(),
      aviso_sustituible_por_pago: z.boolean().optional(),
      no_con_licencia_medica: z.boolean().optional(),
      exige_hechos: z.string().optional(),
      exige_firma_del_trabajador: z.boolean().optional(),
      carta: z.boolean(),
      por_confirmar: z.boolean(),
    }),
  ),
  impedimentos: z.array(
    z.object({
      clave: z.enum(['cotizaciones_pendientes', 'licencia_medica', 'fuero']),
      texto: z.string(),
      articulo: z.string(),
      que_hacer: z.string(),
      impide: z.boolean(),
      por_confirmar: z.boolean(),
    }),
  ),
  pasos: z.array(
    z.object({ clave: z.string(), texto: z.string(), plazo: z.string(), por_confirmar: z.boolean() }),
  ),
})
export type ReglasDeDesvinculacion = z.infer<typeof ReglasDeDesvinculacion>

/** Qué tipo de contrato es, según su plazo y su fecha de término. null si no se puede saber. */
export function tipoDeContrato(plazo: string | undefined, fechaTermino: string | undefined): TipoDeContrato | null {
  const texto = normalizar(plazo ?? '')
  if (/\bOBRA\b|\bFAENA\b/.test(texto)) return 'obra_faena'
  if (/INDEFINID/.test(texto)) return 'indefinido'
  if (fechaTermino || /PLAZO FIJO/.test(texto)) return 'plazo_fijo'
  return null
}

export type CotizacionPendiente = { periodo: string; descripcion: string }

export type EntradaDeDesvinculacion = {
  reglas: ReglasDeDesvinculacion
  causal: string
  hoy: string
  fechaTermino: string
  tipo: TipoDeContrato | null
  contratoHasta: string | null
  faenaHasta: string | null
  /** null: no hay cierres de mes con qué comprobarlo. */
  cotizacionesPendientes: CotizacionPendiente[] | null
  /** null: la plataforma no tiene ese dato y hay que preguntarlo. */
  licenciaMedica: boolean | null
  /**
   * Una ausencia justificada que cae entre hoy y el término. La revisión la lee también la constructora: aquí
   * van las fechas y si conviene esperar, nunca de qué se trata.
   */
  ausenciaEnCurso?: { desde: string; hasta: string; impide: boolean } | null
  /** Los días que su propio empleador ya dejó justificados. */
  diasYaJustificados?: { desde: string; hasta: string }[]
  fuero: boolean | null
}

export type Observacion = { clave: string; texto: string; queHacer: string | null; porConfirmar: boolean }

export type RevisionDeDesvinculacion = {
  /** frenar: hay algo que lo impediría; con_riesgos: se puede, revisando esto; sin_impedimentos_a_la_vista: con lo que hay no se ve nada. */
  conclusion: 'frenar' | 'con_riesgos' | 'sin_impedimentos_a_la_vista'
  causal: { clave: string; nombre: string; articulo: string } | null
  impedimentos: Observacion[]
  riesgos: Observacion[]
  /** Lo que no se pudo revisar porque la plataforma no tiene el dato. */
  sinDatos: string[]
  /** El orden propuesto: primero lo que impide, después los papeles. */
  pasos: string[]
}

export function revisarDesvinculacion(e: EntradaDeDesvinculacion): RevisionDeDesvinculacion {
  const causal = e.reglas.causales.find((c) => c.clave === e.causal) ?? null
  const impedimentos: Observacion[] = []
  const riesgos: Observacion[] = []
  const sinDatos: string[] = []
  const regla = (clave: string) => e.reglas.impedimentos.find((i) => i.clave === clave)

  const impedimento = (clave: string, detalle?: string) => {
    const r = regla(clave)
    if (!r) return
    const lista = r.impide ? impedimentos : riesgos
    lista.push({
      clave,
      texto: detalle ? `${r.texto} ${detalle}` : r.texto,
      queHacer: r.que_hacer,
      porConfirmar: r.por_confirmar,
    })
  }

  // Art. 162 inc. 5: las cotizaciones al día son condición del despido por los arts. 159 n.º 4, 5
  // y 6, 160 y 161 (las causales con carta). No rige para el mutuo acuerdo. POR CONFIRMAR CON EL ABOGADO.
  const conCarta = causal?.carta !== false
  if (!conCarta) {
    // Sin carta no se revisan las cotizaciones como condición del término.
  } else if (e.cotizacionesPendientes === null) {
    sinDatos.push('No tengo cierres de mes de este trabajador: no puedo comprobar que sus cotizaciones estén pagadas.')
  } else if (e.cotizacionesPendientes.length > 0) {
    impedimento(
      'cotizaciones_pendientes',
      `Pendiente: ${e.cotizacionesPendientes.map((p) => `${p.periodo} (${p.descripcion})`).join('; ')}.`,
    )
  }
  const { ausenciaEnCurso } = e
  if (ausenciaEnCurso) {
    const lista = ausenciaEnCurso.impide ? impedimentos : riesgos
    lista.push({
      clave: 'ausencia_justificada',
      texto: `Tiene una ausencia justificada ${tramo(ausenciaEnCurso)}. Si fuera por una licencia médica, terminar el contrato en esos días es riesgoso.`,
      queHacer: 'Mirar esa ausencia en «Permisos y faltas» y, si es una licencia, esperar a que termine o revisar la causal con el abogado.',
      porConfirmar: true,
    })
  } else if (e.licenciaMedica === null) sinDatos.push('No sé si tiene una licencia médica en curso: hay que preguntarlo.')
  else if (e.licenciaMedica && causal?.no_con_licencia_medica) {
    // Art. 161 inc. final: con licencia no se puede invocar necesidades de la empresa. Frena.
    const r = regla('licencia_medica')
    impedimentos.push({
      clave: 'licencia_medica',
      texto: r?.texto ?? 'Con una licencia médica en curso no se puede invocar esta causal.',
      queHacer: r?.que_hacer ?? null,
      porConfirmar: r?.por_confirmar ?? true,
    })
  } else if (e.licenciaMedica) impedimento('licencia_medica')
  if (e.fuero === null) sinDatos.push('No sé si tiene fuero (maternal, sindical u otro): hay que preguntarlo.')
  else if (e.fuero) impedimento('fuero')

  if (!causal) {
    riesgos.push({
      clave: 'causal_desconocida',
      texto: 'La causal elegida no está en la lista que revisa la plataforma.',
      queHacer: 'Revisarla con el abogado antes de redactar la carta.',
      porConfirmar: true,
    })
  } else {
    const porConfirmar = causal.por_confirmar
    if (e.tipo === null) {
      sinDatos.push('No pude saber si el contrato es a plazo fijo, por obra o indefinido.')
    } else if (!causal.contratos.includes(e.tipo)) {
      riesgos.push({
        clave: 'causal_no_calza_con_contrato',
        texto: `La causal «${causal.nombre}» no corresponde a un contrato ${NOMBRE_DEL_TIPO[e.tipo]}.`,
        queHacer: 'Elegir otra causal o revisarla con el abogado.',
        porConfirmar,
      })
    }
    if (causal.la_fecha_es_la_del_contrato && e.contratoHasta && e.contratoHasta !== e.fechaTermino) {
      riesgos.push({
        clave: 'fecha_distinta_del_contrato',
        texto: `El contrato vence el ${e.contratoHasta} y se pide terminarlo el ${e.fechaTermino}: con esta causal el término es el día del vencimiento.`,
        queHacer: `Usar el ${e.contratoHasta} como fecha de término, o elegir otra causal.`,
        porConfirmar,
      })
    }
    if (causal.exige_que_la_faena_termine && e.faenaHasta && e.faenaHasta > e.fechaTermino) {
      riesgos.push({
        clave: 'faena_sigue',
        texto: `Según el contrato marco la faena sigue hasta el ${e.faenaHasta}: no se ve que el trabajo haya concluido el ${e.fechaTermino}.`,
        queHacer: 'Tener por escrito qué parte de la obra terminó, o elegir otra causal.',
        porConfirmar,
      })
    }
    if (causal.aviso_dias_antes > 0 && e.fechaTermino < sumarDias(e.hoy, causal.aviso_dias_antes)) {
      riesgos.push({
        clave: 'aviso_corto',
        texto: `Esta causal pide avisar con ${causal.aviso_dias_antes} días de anticipación y faltan menos para el ${e.fechaTermino}.`,
        queHacer: causal.aviso_sustituible_por_pago
          ? `Correr la fecha al ${sumarDias(e.hoy, causal.aviso_dias_antes)} o pagar el mes de aviso.`
          : `Correr la fecha al ${sumarDias(e.hoy, causal.aviso_dias_antes)}.`,
        porConfirmar,
      })
    }
    if (causal.no_con_licencia_medica && e.licenciaMedica === null && !ausenciaEnCurso) {
      riesgos.push({
        clave: 'licencia_sin_revisar',
        texto: 'Con esta causal una licencia médica en curso lo impediría, y no tengo ese dato.',
        queHacer: 'Confirmar que no tiene licencia antes de firmar.',
        porConfirmar,
      })
    }
    if (causal.clave === 'inasistencia' && e.diasYaJustificados?.length) {
      riesgos.push({
        clave: 'dias_ya_justificados',
        texto: `El propio empleador ya dejó justificada su ausencia ${e.diasYaJustificados.map(tramo).join('; ')}: esos días no son una falta sin justificar.`,
        queHacer: 'Sacar esos días de los hechos. Si no queda ninguno, elegir otra causal.',
        porConfirmar,
      })
    }
    if (causal.exige_hechos) {
      riesgos.push({
        clave: 'hechos_por_acreditar',
        texto: `Esta causal exige acreditar los hechos: ${causal.exige_hechos}.`,
        queHacer: 'Tener el registro de asistencia de esos días y que la carta los nombre con fecha.',
        porConfirmar,
      })
    }
  }

  const pasos = [
    ...impedimentos.flatMap((i) => (i.queHacer ? [i.queHacer] : [])),
    ...(causal?.carta === false
      ? ['Documento de término firmado por las dos partes ante ministro de fe']
      : e.reglas.pasos.map((p) => `${p.texto} (${p.plazo})`)),
  ]
  return {
    conclusion:
      impedimentos.length > 0 ? 'frenar' : riesgos.length > 0 || sinDatos.length > 0 ? 'con_riesgos' : 'sin_impedimentos_a_la_vista',
    causal: causal && { clave: causal.clave, nombre: causal.nombre, articulo: causal.articulo },
    impedimentos,
    riesgos,
    sinDatos,
    pasos,
  }
}

const NOMBRE_DEL_TIPO: Record<TipoDeContrato, string> = {
  plazo_fijo: 'a plazo fijo',
  obra_faena: 'por obra o faena',
  indefinido: 'indefinido',
}
