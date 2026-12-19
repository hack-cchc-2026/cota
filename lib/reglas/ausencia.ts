import { z } from 'zod'
import { esFeriado, seTrabaja, sumarDias, type Calendario } from './calendario'
import { esFecha, fechaConAno, fechaLarga } from './fechas'
import { normalizar } from './texto'

// Permisos, vacaciones, faltas y licencias. El trabajador lo conversa con su empleador; aquí está lo
// que el agente revisa antes de redactar el comprobante, el comprobante mismo y qué dice en cada
// momento. Nada de esto afirma qué días da la ley: eso lo confirma el abogado.

export const CLASES_DE_AUSENCIA = ['permiso', 'vacaciones', 'falta', 'licencia'] as const
export type ClaseDeAusencia = (typeof CLASES_DE_AUSENCIA)[number]

/** Cómo se guarda el comprobante: un documento «otro» del trabajador con este papel. */
export const PAPEL_DE_AUSENCIA = 'ausencia'

export const NOMBRE_DE_CLASE: Record<ClaseDeAusencia, string> = {
  permiso: 'Permiso',
  vacaciones: 'Vacaciones',
  falta: 'Justificación de ausencia',
  licencia: 'Licencia médica',
}

export const MOTIVOS_DE_AUSENCIA = [
  'Trámite personal',
  'Asunto familiar',
  'Hora médica',
  'Nacimiento de un hijo',
  'Fallecimiento de un familiar',
  'Matrimonio',
  'Citación de una autoridad',
  'Otro',
] as const

// Para estos la ley puede dar días pagados. Cuáles y cuántos, por confirmar con el abogado.
const PUEDE_TENER_DIAS_POR_LEY: readonly string[] = [
  'Hora médica',
  'Nacimiento de un hijo',
  'Fallecimiento de un familiar',
  'Matrimonio',
  'Citación de una autoridad',
]

export const DatosDeAusencia = z.object({
  clase: z.enum(CLASES_DE_AUSENCIA),
  desde: z.string(),
  hasta: z.string(),
  /** Solo en permisos y faltas: si esos días se pagan. Lo decide el empleador. */
  conGoce: z.boolean().nullable(),
  /** Solo en permisos y faltas. */
  motivo: z.string(),
  /** Con las palabras de quien lo registra. */
  detalle: z.string(),
  /** Solo en licencias. Nunca el diagnóstico. */
  folio: z.string(),
})
export type DatosDeAusencia = z.infer<typeof DatosDeAusencia>

/** Lo que queda guardado junto al comprobante. */
export const AusenciaGuardada = DatosDeAusencia.extend({
  /** Días de trabajo de la obra que abarca. */
  dias: z.number(),
  /** Lo que al agente le llamó la atención al redactarlo. */
  ojo: z.array(z.string()),
  /** Cuándo quedó justificada sin firma en línea: una licencia, o la foto del comprobante firmado. */
  registradaEn: z.string().optional(),
  /** Se firmó en papel y se subió la foto: nadie comprobó la firma. */
  enPapel: z.boolean().optional(),
  /** El empleador la retiró antes de que se firmara. */
  anulada: z.boolean().optional(),
})
export type AusenciaGuardada = z.infer<typeof AusenciaGuardada>

const conMotivo = (clase: ClaseDeAusencia) => clase === 'permiso' || clase === 'falta'

// Un detalle de salud no se guarda. «Hora médica» y «licencia» sin más no lo son.
const DATO_DE_SALUD =
  /\b(DIAGNOSTIC\w*|ENFERM\w*|OPERACION|OPERAD[OA]|OPERARSE|CIRUGIA|CANCER|TUMOR|COVID|GRIPE|RESFRI\w*|FIEBRE|DOLOR\w*|LUMBAGO|FRACTUR\w*|ESGUINCE|LESION\w*|HERNIA|DEPRESI\w*|ANSIEDAD|ESTRES|PSICOLOG\w*|PSIQUIATR\w*|EMBARAZ\w*|DIABET\w*|HIPERTENS\w*|INFECCION|QUIMIOTERAPIA|DIALISIS|VIH|SIDA|ALCOHOL\w*|DROGA\w*|ADICCION\w*|TRATAMIENTO|REMEDIOS?|MEDICAMENTOS?)\b/

const ACCIDENTE = /\bACCIDENT\w*/

export const traeDatoDeSalud = (texto: string) => DATO_DE_SALUD.test(normalizar(texto))

/** Los días de ese tramo en que la obra abre para este contrato. */
export function diasDeTrabajo(desde: string, hasta: string, calendario: Calendario): string[] {
  const dias: string[] = []
  for (let dia = desde; dia <= hasta && dias.length < 400; dia = sumarDias(dia, 1)) {
    if (seTrabaja(dia, calendario)) dias.push(dia)
  }
  return dias
}

/** De lunes a viernes, sin los feriados que conoce el sistema. */
export function diasHabiles(desde: string, hasta: string): number {
  let cuenta = 0
  for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) {
    const semana = new Date(`${dia}T00:00:00Z`).getUTCDay()
    if (semana !== 0 && semana !== 6 && !esFeriado(dia)) cuenta++
  }
  return cuenta
}

/** El primer día de trabajo después de la ausencia, o null si el contrato termina antes. */
export function diaDeRegreso(hasta: string, calendario: Calendario): string | null {
  for (let i = 1; i <= 30; i++) {
    const dia = sumarDias(hasta, i)
    if (seTrabaja(dia, calendario)) return dia
  }
  return null
}

/** El calendario de una persona: el de la obra, hasta donde llega su propio contrato. */
export const hastaSuContrato = (calendario: Calendario, termino: string | null): Calendario =>
  termino && esFecha(termino) && !(calendario.hasta && esFecha(calendario.hasta) && calendario.hasta <= termino)
    ? { ...calendario, hasta: termino }
    : calendario

/**
 * Hasta qué día falta de corrido: si al terminar esta empieza otra (una licencia que se renueva, un permiso
 * pegado a las vacaciones), el regreso es después de la última.
 */
export function hastaCuandoFalta(a: { hasta: string }, otras: { desde: string; hasta: string }[], calendario: Calendario): string {
  let hasta = a.hasta
  for (;;) {
    const regreso = diaDeRegreso(hasta, calendario)
    const sigue = regreso ? otras.filter((o) => cubre(o, regreso)).map((o) => o.hasta).sort().at(-1) : undefined
    if (!sigue) return hasta
    hasta = sigue
  }
}

/** El último día de trabajo que abarca: ese día se recuerda que vuelve. */
export const ultimoDiaDeTrabajo = (a: { desde: string; hasta: string }, calendario: Calendario) =>
  diasDeTrabajo(a.desde, a.hasta, calendario).at(-1) ?? null

export const cubre = (a: { desde: string; hasta: string }, fecha: string) => a.desde <= fecha && fecha <= a.hasta

const MAXIMO_DE_DIAS = 200
const DETALLE_MINIMO = 10
const cuantosDias = (n: number, que = 'día') => `${n} ${que}${n === 1 ? '' : 's'}`

/** «del lunes 14 al viernes 18 de diciembre»: el mes va una sola vez si es el mismo. */
export const tramo = ({ desde, hasta }: { desde: string; hasta: string }) =>
  desde === hasta
    ? `del ${fechaLarga(desde)}`
    : `del ${desde.slice(0, 7) === hasta.slice(0, 7) ? fechaLarga(desde).replace(/ de .*/, '') : fechaLarga(desde)} al ${fechaLarga(hasta)}`

export type RevisionDeAusencia = {
  /** Con esto no se puede redactar todavía. */
  falta: string[]
  /** Se puede redactar, pero conviene mirarlo antes de enviarlo. */
  ojo: string[]
}

/** Lo que el agente le contesta al contratista antes de redactar el comprobante. */
export function revisarAusencia(
  datos: DatosDeAusencia,
  {
    hoy,
    nombre,
    calendario,
    marcados,
    otras,
    contratoHasta = null,
  }: {
    hoy: string
    nombre: string
    calendario: Calendario
    /** Los días en que la persona marcó asistencia. */
    marcados: string[]
    /** Sus otras ausencias que siguen en pie. */
    otras: { clase: ClaseDeAusencia; desde: string; hasta: string }[]
    /** Cuándo termina su contrato de trabajo, si tiene fecha. */
    contratoHasta?: string | null
  },
): RevisionDeAusencia {
  const falta: string[] = []
  const ojo: string[] = []
  const { clase, desde, hasta } = datos
  if (!esFecha(desde) || !esFecha(hasta)) return { falta: ['Dime desde y hasta qué día.'], ojo }
  if (hasta < desde) return { falta: [`La fecha de término es anterior a la de inicio: revísalas.`], ojo }
  if (sumarDias(desde, MAXIMO_DE_DIAS) < hasta) return { falta: ['Son demasiados días para un solo comprobante: revisa las fechas.'], ojo }

  if (clase === 'falta' && hasta > hoy) falta.push('Una falta se justifica cuando ya pasó. Si todavía no llega ese día, regístralo como permiso.')
  if (clase === 'licencia' && !datos.folio.trim()) falta.push('Me falta el folio de la licencia. Solo el folio y las fechas, sin el diagnóstico.')
  if (conMotivo(clase)) {
    if (!(MOTIVOS_DE_AUSENCIA as readonly string[]).includes(datos.motivo)) falta.push('Elige el motivo.')
    if (datos.detalle.trim().length < DETALLE_MINIMO) falta.push('Cuéntame en una frase qué te pidió o qué pasó. Va tal como lo escribas.')
    if (datos.conGoce === null) falta.push('Dime si esos días se pagan. Eso lo decides tú, yo no lo supongo.')
  }
  if (traeDatoDeSalud(`${datos.detalle} ${datos.folio}`)) {
    falta.push('Saca el detalle de salud: no hace falta y no lo guardamos. Basta «hora médica» o, si hay licencia, su folio.')
  }
  if (ACCIDENTE.test(normalizar(datos.detalle))) {
    falta.push('Un accidente del trabajo o de trayecto no va por aquí: se denuncia en la mutual y se le avisa a la constructora hoy mismo.')
  }
  const cruzada = otras.find((o) => o.desde <= hasta && desde <= o.hasta)
  if (cruzada) falta.push(`${nombre} ya tiene ${NOMBRE_DE_CLASE[cruzada.clase].toLowerCase()} ${tramo(cruzada)}. Cambia las fechas o, si todavía no está firmado, retira el anterior.`)
  const dias = diasDeTrabajo(desde, hasta, calendario)
  if (dias.length === 0) falta.push('En esas fechas la obra no trabaja: no hace falta un comprobante.')

  const vino = marcados.filter((dia) => cubre(datos, dia))
  if (vino.length > 0) ojo.push(`${nombre} marcó asistencia ${vino.length === 1 ? `el ${fechaLarga(vino[0]!)}` : `${vino.length} de esos días`}. Revisa las fechas antes de enviarlo.`)
  if (clase === 'permiso' && desde < hoy) ojo.push('El permiso empieza antes de hoy. Si ya faltó, quizá corresponde «Justificar una falta».')
  if (clase === 'vacaciones') {
    ojo.push(`Cuento ${cuantosDias(diasHabiles(desde, hasta), 'día')} de lunes a viernes, sin los feriados de fecha fija. No llevo el saldo: confirma tú cuántos días le quedan.`)
    if (desde < hoy) ojo.push('Las vacaciones empiezan antes de hoy. Acuérdenlas por escrito antes de que empiecen.')
  }
  if (PUEDE_TENER_DIAS_POR_LEY.includes(datos.motivo) && datos.conGoce === false) {
    ojo.push('Para este motivo la ley puede dar días pagados. Antes de dejarlo sin pago, confírmalo con el abogado.')
  }
  const suFin = hastaSuContrato(calendario, contratoHasta).hasta
  if (suFin && suFin !== calendario.hasta && hasta >= suFin) {
    ojo.push(`Su contrato de trabajo termina el ${fechaConAno(suFin)}, ${hasta > suFin ? 'antes de que termine esta ausencia' : 'el mismo día que esta ausencia'}. El comprobante no lo alarga: si va a seguir, hace falta un anexo.`)
  } else if (calendario.hasta && esFecha(calendario.hasta) && hasta > calendario.hasta) {
    ojo.push(`El contrato marco termina el ${fechaConAno(calendario.hasta)}, antes de que termine esta ausencia.`)
  }
  return { falta, ojo }
}

const TITULO: Record<ClaseDeAusencia, string> = {
  permiso: 'COMPROBANTE DE PERMISO',
  vacaciones: 'COMPROBANTE DE VACACIONES',
  falta: 'JUSTIFICACIÓN DE AUSENCIA',
  licencia: 'REGISTRO DE LICENCIA MÉDICA',
}

const ACUERDO: Record<ClaseDeAusencia, string> = {
  permiso: 'El trabajador declara que pidió este permiso y el empleador declara que se lo dio en estas condiciones.',
  vacaciones: 'El trabajador y el empleador declaran que acordaron estas fechas de vacaciones.',
  falta: 'El trabajador declara que no asistió por este motivo y el empleador declara que recibió su explicación y deja la ausencia justificada.',
  licencia: 'El empleador registra que recibió la licencia. Este registro no lleva el diagnóstico.',
}

export function maquetaDeAusencia(
  datos: DatosDeAusencia,
  partes: { empresa: { razonSocial: string; rut: string }; trabajador: { nombre: string; rut: string | null }; obra: string },
  calendario: Calendario,
  regreso = diaDeRegreso(datos.hasta, calendario),
): string {
  const dias = diasDeTrabajo(datos.desde, datos.hasta, calendario).length
  const fechas = datos.desde === datos.hasta ? `El ${fechaConAno(datos.desde)}` : `Desde el ${fechaConAno(datos.desde)} hasta el ${fechaConAno(datos.hasta)}, los dos incluidos`
  return [
    TITULO[datos.clase],
    '',
    `Empleador: ${partes.empresa.razonSocial}, RUT ${partes.empresa.rut}.`,
    `Trabajador: ${partes.trabajador.nombre}${partes.trabajador.rut ? `, RUT ${partes.trabajador.rut}` : ''}.`,
    `Obra: ${partes.obra}.`,
    '',
    `Días: ${fechas}. ${dias === 1 ? 'Es' : 'Son'} ${cuantosDias(dias)} de trabajo en la obra.`,
    ...(regreso ? [`Regreso: el ${fechaLarga(regreso)}.`] : []),
    ...(conMotivo(datos.clase)
      ? ['', `Motivo: ${datos.motivo}. «${datos.detalle.trim().replace(/\s+/g, ' ')}»`, `Pago: estos días ${datos.conGoce ? 'se pagan (con goce de sueldo)' : 'no se pagan (sin goce de sueldo)'}.`]
      : []),
    ...(datos.clase === 'licencia' ? ['', `Folio de la licencia: ${datos.folio.trim()}.`] : []),
    '',
    ACUERDO[datos.clase],
    ...(datos.clase === 'licencia' ? [] : ['Cada uno se queda con una copia. Este comprobante no cambia el contrato de trabajo.']),
  ].join('\n')
}

export const NOMBRE_DEL_COMPROBANTE = (d: { clase: ClaseDeAusencia; desde: string; hasta: string }) => `${NOMBRE_DE_CLASE[d.clase]} ${tramo(d)}`

// ───────── Cuándo vuelve a aparecer el agente ─────────

export type EstadoDeAusencia =
  /** Redactada: falta que el contratista la envíe. */
  | 'por_enviar'
  /** Enviada: falta la firma del trabajador. */
  | 'por_firmar'
  /** El trabajador la leyó y no está de acuerdo. */
  | 'objetada'
  /** Firmada por los dos, o registrada: los días quedan justificados. */
  | 'lista'

export function estadoDeAusencia(a: { enviada: boolean; firmoElTrabajador: boolean; registrada: boolean; objetada: boolean }): EstadoDeAusencia {
  if (a.firmoElTrabajador || a.registrada) return 'lista'
  if (!a.enviada) return 'por_enviar'
  return a.objetada ? 'objetada' : 'por_firmar'
}

const HORA = 3_600_000

/**
 * Si toca recordar una ausencia sin firma: al día siguiente, o a las 2 horas si empieza mañana, hoy o
 * ya empezó, porque el trabajador quedaría faltando sin respaldo.
 */
export function tocaRecordarFirma(a: { estado: EstadoDeAusencia; desde: string; esperaDesde: Date }, ahora: Date, hoy: string): boolean {
  if (a.estado === 'lista') return false
  const horas = a.desde <= sumarDias(hoy, 1) ? 2 : 24
  return ahora.getTime() - a.esperaDesde.getTime() >= horas * HORA
}

/**
 * Si le tocaba volver hoy y no vino. Solo se sabe cuando llegó la asistencia del día. Desde el segundo
 * día lo sigue el parte de la mañana, como cualquier ausencia.
 */
export function noVolvio(
  a: { hasta: string },
  { hoy, calendario, llegoLaAsistencia, vino, otraAusencia }: { hoy: string; calendario: Calendario; llegoLaAsistencia: boolean; vino: boolean; otraAusencia: boolean },
): boolean {
  return llegoLaAsistencia && !vino && !otraAusencia && diaDeRegreso(a.hasta, calendario) === hoy
}

type Mensaje = { asunto: string; texto: string }

type DelAviso = { nombre: string; clase: ClaseDeAusencia; desde: string; hasta: string }
const DE_LA_CLASE: Record<ClaseDeAusencia, string> = { permiso: 'del permiso', vacaciones: 'de las vacaciones', falta: 'de la ausencia', licencia: 'de la licencia' }
/** «de las vacaciones del lunes 14 al viernes 18 de diciembre». */
const deSuAusencia = (a: DelAviso) => `${DE_LA_CLASE[a.clase]} ${tramo(a)}`

export function recordarFirma(a: DelAviso & { estado: EstadoDeAusencia }, hoy: string): { alContratista: Mensaje; alTrabajador: Mensaje | null } {
  const riesgo =
    a.clase === 'falta'
      ? 'Mientras no esté firmada, esa falta sigue sin respaldo.'
      : a.desde <= hoy
        ? 'Ya empezó y todavía no tiene respaldo escrito.'
        : 'Conviene que quede listo antes de que empiece.'
  const alContratista: Record<EstadoDeAusencia, Mensaje> = {
    por_enviar: {
      asunto: `Falta enviar el comprobante de ${a.nombre}`,
      texto: `Dejé redactado el comprobante ${deSuAusencia(a)}. Revíselo y envíelo en «Permisos y faltas». ${riesgo}`,
    },
    por_firmar: {
      asunto: `${a.nombre} todavía no firma su comprobante`,
      texto: `Es el comprobante ${deSuAusencia(a)}. ${riesgo} Si no puede firmar desde el teléfono, imprima el comprobante, fírmenlo los dos y suba una foto en «Permisos y faltas».`,
    },
    objetada: {
      asunto: `${a.nombre} espera que corrija su comprobante`,
      texto: `No estuvo de acuerdo con el comprobante ${deSuAusencia(a)}. Conversen qué está mal, retírelo y haga uno nuevo en «Permisos y faltas». ${riesgo}`,
    },
    lista: { asunto: '', texto: '' },
  }
  const de = a.clase === 'vacaciones' ? 'por tus vacaciones' : a.clase === 'permiso' ? 'por tu permiso' : 'por tu ausencia'
  return {
    alContratista: alContratista[a.estado],
    alTrabajador:
      a.estado === 'por_firmar'
        ? {
            asunto: 'Te falta firmar un comprobante',
            texto: `Es ${de} ${tramo(a)}. Léelo en «Firmar». Si algo no calza con lo que conversaron, no lo firmes y dilo ahí mismo.`,
          }
        : null,
  }
}

/** Lo que recibe el contratista cuando los dos quedaron a la par. */
export function avisarAcuerdo(a: DelAviso): Mensaje {
  return {
    asunto: `${a.nombre} y usted quedaron de acuerdo`,
    texto: `${a.nombre} leyó y firmó el comprobante ${deSuAusencia(a)}. Cada uno tiene su copia y esos días quedan justificados: no los voy a contar como falta. A la constructora solo le aviso las fechas, sin el motivo.`,
  }
}

export function preguntarPorElRegreso(a: DelAviso): Mensaje {
  return {
    asunto: `${a.nombre} volvía hoy y no marcó`,
    texto: `Hoy era su primer día después ${deSuAusencia(a)}. ¿Qué pasó? Si sigue sin poder venir, regístrelo en «Permisos y faltas» y yo redacto el comprobante. Si tiene licencia, basta el folio y las fechas, sin el diagnóstico. Si vino y no marcó, dígaselo al administrativo de obra. Solo pregunto: no lo trato como abandono.`,
  }
}

/** A la constructora solo le llega que no viene y cuándo vuelve, nunca el motivo ni el tipo. */
export function avisarAusenciaJustificada(a: DelAviso, contratista: string, regreso: string | null, reclamados: string[] = []): Mensaje {
  // El trabajador ya dijo que ese día vino: las dos versiones no calzan y lo aclara la constructora, que es
  // la única que las ve juntas. Al empleador no se le cuenta el reclamo.
  const choca = reclamados.length > 0 ? reclamados.map(fechaLarga).join(', el ') : null
  return {
    asunto: choca ? `La ausencia de ${a.nombre} no calza con lo que esa persona dijo` : `${a.nombre} tiene una ausencia justificada`,
    texto: `${contratista} dejó justificada la ausencia de ${a.nombre} ${tramo(a)}.${regreso ? ` Vuelve el ${fechaLarga(regreso)}.` : ''} ${
      choca
        ? `Pero ${a.nombre} reclamó que trabajó el ${choca}. Revíselo con esa persona antes de dar el día por ausente.`
        : 'No tiene que hacer nada: esos días no los cuento como falta.'
    } El motivo queda entre el trabajador y su empleador.`,
  }
}

export function recordarRegreso(a: DelAviso, regreso: string): { alContratista: Mensaje; alTrabajador: Mensaje } {
  return {
    alContratista: {
      asunto: `${a.nombre} vuelve el ${fechaLarga(regreso)}`,
      texto: `Se cumple el plazo ${deSuAusencia(a)}. Si no va a volver ese día, regístrelo antes en «Permisos y faltas» para que no aparezca faltando.`,
    },
    alTrabajador: {
      asunto: `Vuelves a la obra el ${fechaLarga(regreso)}`,
      texto: 'Es tu próximo día de trabajo. Si no vas a poder volver, conversa hoy con tu empleador para dejarlo por escrito.',
    },
  }
}

export function avisarQueVino(a: DelAviso, hoy: string, marco = true): Mensaje {
  if (!marco) {
    return {
      asunto: `${a.nombre} está en su ficha de hoy y tiene una ausencia registrada`,
      texto: `Usted declaró que vino el ${fechaLarga(hoy)}, y ese día está dentro ${deSuAusencia(a)}. Si fue un error, corrija la ficha en «Ficha del día». Si volvió antes, no tiene que hacer nada más: ese día cuenta como trabajado.`,
    }
  }
  return {
    asunto: `${a.nombre} marcó hoy y tiene una ausencia registrada`,
    texto: `Marcó el ${fechaLarga(hoy)} y está dentro ${deSuAusencia(a)}. ¿Volvió antes o las fechas están mal? Aclárelo con la persona antes del cierre de mes: los días que marcó cuentan como asistencia.`,
  }
}
