import { firmadoPorLosDos } from './contrato'
import type {
  Arreglo,
  CampoDeMarco,
  CampoDeTrabajador,
  Cita,
  Evidencia,
  FichaTrabajador,
  Hallazgo,
  ReglasDelMarco,
} from '../tipos'
import {
  elegirAcreditacion,
  esEnAltura,
  PAPELES_SEGUN_EL_CASO,
  type PapelSegunElCaso,
} from './acreditaciones'
import { cubreFaena, type Faena } from './faenas'
import { esFecha } from './fechas'
import { cabeEn, HORAS_SEMANALES_MAXIMAS, horasSemanales, leerHorario, problemaDeJornada } from './jornada'
import { buscarPapel, PAPELES_EXIGIDOS, type Papel } from './legajo'
import { formatearRut } from './rut'
import { contieneFrase, normalizar } from './texto'

export const REGLAS_FIJAS = [
  'tiene_contrato',
  'contrato_completo',
  'rut_valido',
  'mismo_trabajador',
  'empleador_es_contratista',
  'lugar_es_la_obra',
  'funcion_cubre_faena',
  'fechas_en_plazo',
  'sueldo_minimo',
  'jornada_en_horario',
  'firmas_presentes',
  'legajo_completo',
  'edad_minima',
  'permiso_trabajo',
  'examen_altura',
] as const
export type ReglaFija = (typeof REGLAS_FIJAS)[number]

// Ley 21.830, art. 1: $553.553 desde el 1 de mayo de 2026 (mayores de 18 y hasta 65 años);
// $412.938 para menores de 18 y mayores de 65 (art. 2). Se reajusta el 1 de enero de 2027, con
// decreto a más tardar el 15 de enero de 2027: actualizar los dos montos con ese decreto. Jornada
// de 30 horas o menos: proporcional; más de 30: íntegro. POR CONFIRMAR CON EL ABOGADO.
export const SUELDO_MINIMO = 553_553

/** Lo que el código no puede resolver y le toca juzgar al modelo. */
export type Pendiente = {
  regla: ReglaFija
  pregunta: string
  evidencias: Cita[]
  /** Lo que no calza, dicho por el código: si el modelo no da por cumplida la regla, es su descripción. */
  problema?: string
}

export type ResultadoDeReglas = {
  hallazgos: Hallazgo[]
  pendientes: Pendiente[]
  /** Lo que la razón del veredicto tiene que decir aunque no sea un problema. */
  notas: string[]
  /** Los papeles que exige el caso y valen hasta una fecha, vencidos o no. */
  vencimientos: { papel: string; documentoId: string; hasta: string }[]
}

export type Leido<F> = { documentoId: string; ficha: F }

export type Entrada = {
  marco: Leido<ReglasDelMarco>
  /** null si no hay un contrato de trabajo en el legajo. */
  contrato: Leido<FichaTrabajador> | null
  /** Del más nuevo al más antiguo. */
  anexos: Leido<FichaTrabajador>[]
  /** Otros documentos leídos del legajo. */
  otros: Leido<FichaTrabajador>[]
  papeles: Papel[]
  faenas: Faena[]
  /** AAAA-MM-DD: un papel vencido no sirve aunque cubriera el primer día. */
  hoy: string
}

type Encontrado = { valor: string; cita: Cita }

function buscar<C extends string>(
  leido: Leido<{
    datos: { campo: C; valor: string; pagina: number; texto: string; documentoId?: string }[]
  }>,
  campo: C,
): Encontrado | null {
  const dato = leido.ficha.datos.find((d) => d.campo === campo)
  if (!dato) return null
  const { valor, pagina, texto, documentoId = leido.documentoId } = dato
  return { valor, cita: { clase: 'cita', documentoId, pagina, texto } }
}

const firmoCon = (ficha: FichaTrabajador, quien: 'trabajador' | 'empleador') =>
  ficha.firmas.some((f) => f.quien === quien && f.presente)

export function aplicarReglasFijas(entrada: Entrada): ResultadoDeReglas {
  const { marco, contrato } = entrada
  const hallazgos: Hallazgo[] = []
  const pendientes: Pendiente[] = []
  const notas: string[] = []
  const vencimientos: ResultadoDeReglas['vencimientos'] = []

  const observar = (
    regla: ReglaFija,
    gravedad: Hallazgo['gravedad'],
    descripcion: string,
    evidencias: Evidencia[],
    arreglo: Omit<Arreglo, 'documentoId'> | null,
  ) =>
    hallazgos.push({
      origen: 'codigo',
      regla,
      gravedad,
      descripcion,
      evidencias,
      arreglo: arreglo && { ...arreglo, documentoId: null },
    })
  const preguntar = (
    regla: ReglaFija,
    pregunta: string,
    datos: (Encontrado | null | undefined)[],
    problema?: string | null,
  ) =>
    pendientes.push({
      regla,
      pregunta,
      evidencias: datos.flatMap((d) => d?.cita ?? []),
      ...(problema && { problema }),
    })

  revisarPapeles()
  if (!contrato) {
    observar(
      'tiene_contrato',
      'no_apto',
      'No hay un contrato de trabajo escrito y legible en el legajo.',
      [{ clase: 'ausencia', documentoId: null, falta: 'Contrato de trabajo' }],
      { tipo: 'pedir_documento', resumen: 'Pedir al contratista el contrato de trabajo.' },
    )
    return { hallazgos, pendientes, notas, vencimientos }
  }

  const delMarco = (campo: CampoDeMarco) => buscar(marco, campo)
  const obra = delMarco('obra')
  const direccion = delMarco('direccion_obra')
  const esLaObra = (texto: string) =>
    [obra, direccion].some((o) => o !== null && contieneFrase(texto, o.valor))

  const vigentes = entrada.anexos.filter(({ ficha }) => firmadoPorLosDos(ficha))
  const traslado = vigentes.find((anexo) => {
    const destino = buscar(anexo, 'lugar')
    return destino !== null && esLaObra(destino.valor)
  })
  /** El dato del anexo más nuevo que lo menciona o, si no hay, el del contrato. */
  const vigente = (campo: CampoDeTrabajador): Encontrado | null => {
    for (const documento of [...vigentes, contrato]) {
      const dato = buscar(documento, campo)
      if (dato) return dato
    }
    return null
  }

  revisarPersonas(contrato)
  revisarLugarYFechas()
  revisarFuncion()
  revisarSueldo()
  revisarJornada()
  revisarEdad()
  revisarAcreditaciones()

  for (const quien of ['trabajador', 'empleador'] as const) {
    if (firmoCon(contrato.ficha, quien)) continue
    observar(
      'firmas_presentes',
      'no_apto',
      `Al contrato le falta la firma del ${quien}.`,
      [{ clase: 'ausencia', documentoId: contrato.documentoId, falta: `Firma del ${quien}` }],
      { tipo: 'pedir_firma', resumen: `Pedir la firma del ${quien}.` },
    )
  }
  return { hallazgos, pendientes, notas, vencimientos }

  function pedirDato(campo: CampoDeTrabajador, nombre: string) {
    const documentoId = contrato!.documentoId
    const ilegible = contrato!.ficha.ilegibles.includes(campo)
    observar(
      'contrato_completo',
      'observado',
      ilegible ? `No se alcanza a leer ${nombre}.` : `El contrato no dice ${nombre}.`,
      [{ clase: 'ausencia', documentoId, falta: nombre }],
      ilegible
        ? { tipo: 'pedir_documento', resumen: 'Pedir el contrato de nuevo, completo y legible.' }
        : { tipo: 'anexo', resumen: `Anexo que indique ${nombre}.` },
    )
  }

  function revisarPersonas(contrato: Leido<FichaTrabajador>) {
    const rut = buscar(contrato, 'trabajador_rut')
    const propio = rut && formatearRut(rut.valor)
    if (!rut) {
      pedirDato('trabajador_rut', 'el RUT del trabajador')
    } else if (!propio) {
      observar('rut_valido', 'observado', `El RUT ${rut.valor} no es válido.`, [rut.cita], {
        tipo: 'contrato_corregido',
        resumen: 'Corregir el RUT del trabajador.',
      })
    } else {
      for (const documento of [...entrada.anexos, ...entrada.otros]) {
        const otro = buscar(documento, 'trabajador_rut')
        if (!otro || formatearRut(otro.valor) === propio) continue
        observar(
          'mismo_trabajador',
          'observado',
          `«${documento.ficha.titulo}» trae el RUT ${otro.valor} y el contrato, ${rut.valor}.`,
          [otro.cita, rut.cita],
          { tipo: 'pedir_documento', resumen: 'Pedir el papel que corresponde al trabajador.' },
        )
      }
    }

    const empleador = buscar(contrato, 'empleador_rut')
    const contratista = delMarco('contratista_rut')
    const esperado = contratista && formatearRut(contratista.valor)
    const recibido = empleador && formatearRut(empleador.valor)
    if (!esperado || !recibido) {
      preguntar('empleador_es_contratista', '¿El empleador es el contratista del contrato marco?', [
        buscar(contrato, 'empleador_nombre') ?? empleador,
        delMarco('contratista_nombre') ?? contratista,
      ])
    } else if (esperado !== recibido) {
      observar(
        'empleador_es_contratista',
        'no_apto',
        'El empleador del contrato no es el contratista del contrato marco.',
        [empleador.cita, contratista.cita],
        { tipo: 'pedir_documento', resumen: 'Aclarar quién es el empleador.' },
      )
    }
  }

  function revisarLugarYFechas() {
    const lugar = vigente('lugar')
    const enLaObra = traslado !== undefined || (lugar !== null && esLaObra(lugar.valor))
    if (!lugar) {
      pedirDato('lugar', 'en qué obra se trabaja')
    } else if (!enLaObra) {
      const sinFirmar = entrada.anexos.length > vigentes.length
      preguntar(
        'lugar_es_la_obra',
        `¿El contrato es para esta obra? Si nombra otra obra, es no apto; si no dice cuál es, observado.${
          sinFirmar ? ' Hay un anexo sin todas las firmas: no cuenta.' : ''
        }`,
        [lugar, obra],
      )
    }

    const desde = delMarco('fecha_inicio')
    const hasta = delMarco('fecha_termino')
    if (!desde || !hasta || !esFecha(desde.valor) || !esFecha(hasta.valor)) {
      preguntar('fechas_en_plazo', 'El contrato marco no trae fechas claras de inicio y término.', [
        desde,
        hasta,
      ])
      return
    }

    // Si viene de otra obra, importa desde cuándo está en esta y no cuándo lo contrataron.
    const inicio = buscar(traslado ?? contrato!, 'fecha_inicio')
    if (!inicio) {
      if (traslado) {
        preguntar('fechas_en_plazo', 'El anexo de traslado no dice desde cuándo rige.', [
          buscar(traslado, 'lugar'),
        ])
      } else {
        pedirDato('fecha_inicio', 'cuándo empieza')
      }
    } else if (!esFecha(inicio.valor)) {
      preguntar('fechas_en_plazo', '¿Cuándo empieza a trabajar en esta obra?', [inicio, desde])
    } else if (inicio.valor < desde.valor || inicio.valor > hasta.valor) {
      const cuando = inicio.valor < desde.valor ? 'antes de que parta' : 'después de que termina'
      observar(
        'fechas_en_plazo',
        'observado',
        `El trabajo empieza ${cuando} el contrato marco.`,
        [inicio.cita, desde.cita, hasta.cita],
        { tipo: 'anexo', resumen: 'Anexo con la fecha de inicio en esta obra.' },
      )
    }

    const termino = vigente('fecha_termino')
    const plazo = vigente('plazo')
    if (termino && esFecha(termino.valor)) {
      if (termino.valor > hasta.valor) {
        notas.push(
          `El contrato dura más que el contrato marco: queda habilitado en esta obra solo hasta el ${hasta.valor}.`,
        )
      }
    } else if (!termino && !plazo) {
      pedirDato('plazo', 'cuánto dura')
    } else {
      // «Hasta el término de la obra» sirve si se sabe qué obra es; si no, ya se pregunta arriba.
      const texto = normalizar(`${plazo?.valor ?? ''} ${termino?.valor ?? ''}`)
      const porObra = /(TERMINO|TERMINE|FIN) (DE )?(LA |ESTA )?(OBRA|FAENA)/.test(texto)
      if (!texto.includes('INDEFINID') && !porObra) {
        preguntar('fechas_en_plazo', '¿Queda claro hasta cuándo dura el contrato?', [
          plazo ?? termino,
        ])
      }
    }
  }

  function revisarFuncion() {
    const funcion = vigente('funcion')
    const faena = delMarco('faena')
    if (!funcion) {
      pedirDato('funcion', 'qué función cumple')
    } else if (!faena || !cubreFaena(funcion.valor, faena.valor, entrada.faenas)) {
      preguntar(
        'funcion_cubre_faena',
        `¿La función «${funcion.valor}» cubre la faena «${faena?.valor ?? 'sin leer'}»? Escrita de otra forma, cumple. Si es tan genérica que no se sabe qué hace, observado. Si es de otro oficio, no apto.`,
        [funcion, faena],
      )
    }
  }

  function revisarSueldo() {
    const sueldo = vigente('remuneracion')
    const monto = sueldo && Number(sueldo.valor.replace(/\D/g, ''))
    if (!sueldo || !monto) {
      pedirDato('remuneracion', 'cuánto se paga')
    } else if (monto < SUELDO_MINIMO) {
      preguntar(
        'sueldo_minimo',
        `El sueldo escrito es $${monto.toLocaleString('es-CL')}, menos que el mínimo mensual de $${SUELDO_MINIMO.toLocaleString('es-CL')}. ¿Es el sueldo base mensual y la jornada pasa de 30 horas semanales? Si lo es, no apto. Con 30 horas o menos se compara en proporción y queda observado. Si es por día o a trato, observado y se revisa al cierre del mes.`,
        [sueldo, vigente('jornada')],
      )
    }
    if (!vigente('forma_pago')) pedirDato('forma_pago', 'cada cuánto y cómo se paga')
  }

  function revisarJornada() {
    const jornada = vigente('jornada')
    if (!jornada) {
      pedirDato('jornada', 'la jornada')
      return
    }
    const horario = delMarco('horario_obra')
    const pactada = leerHorario(jornada.cita.texto)
    const horas = horasSemanales(jornada.cita.texto, pactada)
    const cabe = !horario || cabeEn(pactada, leerHorario(horario.cita.texto))
    if (pactada.completo && cabe && horas <= HORAS_SEMANALES_MAXIMAS) return
    const { fuera, exceso } = problemaDeJornada(jornada.cita.texto, horario?.cita.texto ?? null)
    const noCalza = [fuera, exceso].filter(Boolean).join(' ')
    // Si el modelo encuentra la autorización, la da por cumplida y esta frase no se usa.
    // Una frase por problema: cada una se ve como un punto de la lista.
    const sinAutorizacion = fuera?.replace(/\.$/, ', sin autorización escrita del administrador de obra.')
    const problema = [sinAutorizacion, exceso].filter(Boolean).join(' ')
    preguntar(
      'jornada_en_horario',
      `¿La jornada queda dentro del horario de la obra y no pasa de ${HORAS_SEMANALES_MAXIMAS} horas semanales, sin contar la colación? Si una parte queda fuera, solo cumple con autorización escrita del administrador de obra; si no, observado.${noCalza ? ` Lo que no calza: ${noCalza}` : ''}`,
      [jornada, horario],
      problema,
    )
  }

  function revisarEdad() {
    const documento = [contrato!, ...entrada.anexos, ...entrada.otros].find(
      ({ ficha }) => ficha.cumpleEdadMinima === false,
    )
    if (!documento) return
    const { documentoId } = documento
    observar(
      'edad_minima',
      'no_apto',
      'Es menor de 18 años: los trabajos de construcción están prohibidos a menores de 18 (Decreto 1 de 2021). No se arregla con un anexo.',
      [{ clase: 'ausencia', documentoId, falta: 'Edad mínima para la faena' }],
      null,
    )
  }

  function revisarAcreditaciones() {
    const documentos = [contrato!, ...entrada.anexos, ...entrada.otros]
    const funcion = vigente('funcion')
    const enAltura = funcion && esEnAltura(`${funcion.valor} ${funcion.cita.texto}`)
    const [altura, permiso] = PAPELES_SEGUN_EL_CASO
    if (enAltura) exigir(altura, 'La función es en altura', [funcion.cita])
    else avisarVencido(altura)
    if (documentos.some(({ ficha }) => ficha.exigePermiso)) {
      exigir(permiso, 'Tiene que acreditar que puede trabajar', [])
    }
  }

  // Aunque la función no lo exija, un examen que llegó vencido no se deja pasar callado: los
  // papeles del legajo pueden hablar de andamios aunque el contrato diga interiores.
  function avisarVencido({ tipo, nombre }: PapelSegunElCaso) {
    const elegido = elegirAcreditacion(
      entrada.otros.flatMap(({ documentoId, ficha: { acredita } }) =>
        acredita ? [{ documentoId, acredita }] : [],
      ),
      tipo,
    )
    if (!elegido || !esFecha(elegido.acredita.hasta) || elegido.acredita.hasta >= entrada.hoy) return
    const { documentoId, acredita } = elegido
    const papel = nombre.replace(' vigente', '').toLowerCase()
    const cita: Evidencia = acredita.texto
      ? { clase: 'cita', documentoId, pagina: acredita.pagina, texto: acredita.texto }
      : { clase: 'ausencia', documentoId, falta: 'Fecha de vigencia' }
    observar(
      tipo,
      'observado',
      `Trae un ${papel} que venció el ${acredita.hasta.split('-').reverse().join('-')}. Su función no dice que sea en altura; si va a trabajar en altura, necesita uno vigente.`,
      [cita],
      { tipo: 'pedir_documento', resumen: `Pedir el ${papel} vigente, o aclarar que no trabajará en altura.` },
    )
  }

  function exigir({ tipo, nombre, formas }: PapelSegunElCaso, motivo: string, citas: Cita[]) {
    const papel = nombre.replace(' vigente', '').toLowerCase()
    const pedir = { tipo: 'pedir_documento', resumen: `Pedir el ${papel} vigente.` } as const
    const elegido = elegirAcreditacion(
      entrada.otros.flatMap(({ documentoId, ficha: { acredita } }) =>
        acredita ? [{ documentoId, acredita }] : [],
      ),
      tipo,
    )
    if (!elegido) {
      const llego = buscarPapel(entrada.papeles, [...formas])
      observar(
        tipo,
        'no_apto',
        llego
          ? `${motivo} y el archivo que llegó no acredita el ${papel} o no se puede leer.`
          : `${motivo} y falta el ${papel} vigente.`,
        [...citas, { clase: 'ausencia', documentoId: llego?.documentoId ?? null, falta: nombre }],
        pedir,
      )
      return
    }
    const { documentoId, acredita } = elegido
    const { favorable, hasta, pagina, texto } = acredita
    const cita: Evidencia = texto
      ? { clase: 'cita', documentoId, pagina, texto }
      : { clase: 'ausencia', documentoId, falta: 'Fecha de vigencia' }
    if (favorable === 'no') {
      observar(tipo, 'no_apto', `El ${papel} no lo habilita para esta faena.`, [...citas, cita], pedir)
    } else if (favorable === 'no_dice' || !esFecha(hasta)) {
      const falta = favorable === 'no_dice' ? 'si lo habilita' : 'hasta cuándo vale'
      observar(tipo, 'no_apto', `El ${papel} no dice ${falta}.`, [...citas, cita], pedir)
    } else {
      vencimientos.push({ papel, documentoId, hasta })
      const inicio = buscar(traslado ?? contrato!, 'fecha_inicio')?.valor ?? ''
      const desde = inicio > entrada.hoy ? inicio : entrada.hoy
      if (hasta < desde) {
        observar(tipo, 'no_apto', `El ${papel} venció el ${hasta.split('-').reverse().join('-')}.`, [...citas, cita], pedir)
      } else {
        notas.push(`El ${papel} vale hasta el ${hasta}: queda habilitado solo hasta ese día.`)
      }
    }
  }

  function revisarPapeles() {
    for (const { nombre: exigido, formas } of PAPELES_EXIGIDOS) {
      const papel = buscarPapel(entrada.papeles, formas)
      if (!papel) {
        observar(
          'legajo_completo',
          'observado',
          `Falta en el legajo: ${exigido}.`,
          [{ clase: 'ausencia', documentoId: null, falta: exigido }],
          { tipo: 'pedir_documento', resumen: `Pedir firmado: ${exigido}.` },
        )
      } else if (papel.firmado === false) {
        observar(
          'legajo_completo',
          'observado',
          `${exigido}: falta la firma del trabajador.`,
          [{ clase: 'ausencia', documentoId: papel.documentoId, falta: 'Firma del trabajador' }],
          { tipo: 'pedir_firma', resumen: `Pedir la firma en: ${exigido}.` },
        )
      } else if (papel.firmado === null) {
        observar(
          'legajo_completo',
          'observado',
          `${exigido}: el archivo no se puede leer.`,
          [{ clase: 'ausencia', documentoId: papel.documentoId, falta: 'Archivo legible' }],
          { tipo: 'pedir_documento', resumen: `Pedir de nuevo, legible: ${exigido}.` },
        )
      }
    }
  }
}
