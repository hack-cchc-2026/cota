import type {
  Arreglo,
  CampoDeMarco,
  CampoDeTrabajador,
  Cita,
  Evidencia,
  FichaContratoMarco,
  FichaTrabajador,
  Hallazgo,
} from '../tipos'
import { cubreFaena, type Faena } from './faenas'
import { esFecha } from './fechas'
import { formatearRut } from './rut'
import { contieneFrase, normalizar } from './texto'

export type ReglaFija =
  | 'rut_valido'
  | 'fechas_en_plazo'
  | 'lugar_es_la_obra'
  | 'funcion_cubre_faena'
  | 'firmas_presentes'
  | 'legajo_completo'

// Gravedades provisorias: las confirma legal en contenido/legal/reglas-de-cruce.md.
const GRAVEDAD: Record<ReglaFija, Hallazgo['gravedad']> = {
  rut_valido: 'observado',
  fechas_en_plazo: 'observado',
  lugar_es_la_obra: 'no_apto',
  funcion_cubre_faena: 'no_apto',
  firmas_presentes: 'no_apto',
  legajo_completo: 'observado',
}

/** Lo que el código no puede resolver y le toca juzgar al modelo. */
export type Pendiente = { regla: ReglaFija; pregunta: string; evidencias: Cita[] }

export type ResultadoDeReglas = { hallazgos: Hallazgo[]; pendientes: Pendiente[] }

export type Leido<F> = { documentoId: string; ficha: F }

export type Entrada = {
  marco: Leido<FichaContratoMarco>
  contrato: Leido<FichaTrabajador>
  anexos: Leido<FichaTrabajador>[]
  faenas: Faena[]
  /** Nombres de los papeles exigidos y de los que ya están en el legajo. */
  papelesExigidos: string[]
  papelesPresentes: string[]
}

type Encontrado = { valor: string; cita: Cita }

function buscar<C extends string>(
  leido: Leido<{ datos: { campo: C; valor: string; pagina: number; texto: string }[] }>,
  campo: C,
): Encontrado | null {
  const dato = leido.ficha.datos.find((d) => d.campo === campo)
  if (!dato) return null
  const { valor, pagina, texto } = dato
  return { valor, cita: { clase: 'cita', documentoId: leido.documentoId, pagina, texto } }
}

export function aplicarReglasFijas(entrada: Entrada): ResultadoDeReglas {
  const { marco, contrato, anexos } = entrada
  const hallazgos: Hallazgo[] = []
  const pendientes: Pendiente[] = []

  const observar = (
    regla: ReglaFija,
    descripcion: string,
    evidencias: Evidencia[],
    arreglo: Omit<Arreglo, 'documentoId'>,
  ) =>
    hallazgos.push({
      origen: 'codigo',
      regla,
      gravedad: GRAVEDAD[regla],
      descripcion,
      evidencias,
      arreglo: { ...arreglo, documentoId: null },
    })

  const preguntar = (regla: ReglaFija, pregunta: string, evidencias: (Cita | undefined)[]) =>
    pendientes.push({ regla, pregunta, evidencias: evidencias.filter((e) => e !== undefined) })

  const delMarco = (campo: CampoDeMarco) => buscar(marco, campo)
  const delContrato = (campo: CampoDeTrabajador) => buscar(contrato, campo)

  const rut = delContrato('trabajador_rut')
  if (!rut) {
    preguntar('rut_valido', 'No se leyó el RUT del trabajador en el contrato. ¿Falta o no se lee?', [])
  } else if (!formatearRut(rut.valor)) {
    observar('rut_valido', `El RUT ${rut.valor} no es válido.`, [rut.cita], {
      tipo: 'contrato_corregido',
      resumen: 'Corregir el RUT del trabajador.',
    })
  }

  revisarPlazo()
  revisarLugar()

  const faena = delMarco('faena')
  const funcion = delContrato('funcion')
  if (!faena || !funcion || !cubreFaena(funcion.valor, faena.valor, entrada.faenas)) {
    preguntar(
      'funcion_cubre_faena',
      funcion && faena
        ? `¿La función «${funcion.valor}» cubre la faena «${faena.valor}»?`
        : 'Falta la función en el contrato o la faena en el contrato marco.',
      [funcion?.cita, faena?.cita],
    )
  }

  for (const quien of ['trabajador', 'empleador'] as const) {
    if (contrato.ficha.firmas.some((f) => f.quien === quien && f.presente)) continue
    observar(
      'firmas_presentes',
      `Al contrato le falta la firma del ${quien}.`,
      [{ clase: 'ausencia', documentoId: contrato.documentoId, falta: `Firma del ${quien}` }],
      { tipo: 'pedir_firma', resumen: `Pedir la firma del ${quien}.` },
    )
  }

  const presentes = new Set(entrada.papelesPresentes.map(normalizar))
  for (const papel of entrada.papelesExigidos) {
    if (presentes.has(normalizar(papel))) continue
    observar(
      'legajo_completo',
      `Falta en el legajo: ${papel}.`,
      [{ clase: 'ausencia', documentoId: null, falta: papel }],
      { tipo: 'pedir_documento', resumen: `Pedir al contratista: ${papel}.` },
    )
  }

  return { hallazgos, pendientes }

  function revisarPlazo() {
    const desde = delMarco('fecha_inicio')
    const hasta = delMarco('fecha_termino')
    const inicio = delContrato('fecha_inicio')
    const termino = delContrato('fecha_termino')
    const plazo = delContrato('plazo')
    const fechas = [desde, hasta, inicio, termino].filter((f) => f !== null)

    if (!desde || !hasta || !inicio || fechas.some((f) => !esFecha(f.valor))) {
      preguntar(
        'fechas_en_plazo',
        'Faltan fechas o no se entienden. ¿El contrato cabe en el plazo del contrato marco?',
        [...fechas.map((f) => f.cita), plazo?.cita],
      )
      return
    }

    const fuera = [inicio, termino]
      .filter((f) => f !== null)
      .filter((f) => f.valor < desde.valor || f.valor > hasta.valor)
    if (fuera.length > 0) {
      observar(
        'fechas_en_plazo',
        `El contrato queda fuera del plazo del contrato marco (${desde.valor} a ${hasta.valor}).`,
        [...fuera.map((f) => f.cita), desde.cita, hasta.cita],
        { tipo: 'anexo', resumen: 'Ajustar las fechas al plazo del contrato marco.' },
      )
    }

    if (!termino && !(plazo && contieneFrase(plazo.valor, 'indefinido'))) {
      preguntar(
        'fechas_en_plazo',
        plazo
          ? `El contrato no trae fecha de término. ¿El plazo «${plazo.valor}» es demasiado abierto?`
          : 'El contrato no dice cuánto dura.',
        [plazo?.cita, hasta.cita],
      )
    }
  }

  function revisarLugar() {
    const obra = delMarco('obra')
    const direccion = delMarco('direccion_obra')
    const lugar = delContrato('lugar')
    const esLaObra = (texto: string) =>
      [obra, direccion].some((o) => o !== null && contieneFrase(texto, o.valor))

    if (lugar && esLaObra(lugar.valor)) return

    const trasladado = anexos.some((anexo) => {
      const destino = buscar(anexo, 'lugar')
      const firmado = (['trabajador', 'empleador'] as const).every((quien) =>
        anexo.ficha.firmas.some((f) => f.quien === quien && f.presente),
      )
      return destino !== null && firmado && esLaObra(destino.valor)
    })
    if (trasladado) return

    // «Torre B» a secas puede ser la obra escrita a medias: eso lo juzga el modelo.
    const aMedias =
      lugar && [obra, direccion].some((o) => o !== null && contieneFrase(o.valor, lugar.valor))
    if (!lugar || !obra || aMedias) {
      preguntar('lugar_es_la_obra', '¿El lugar de trabajo del contrato es la obra?', [
        lugar?.cita,
        obra?.cita,
      ])
      return
    }

    observar(
      'lugar_es_la_obra',
      `El contrato es para «${lugar.valor}» y la obra es «${obra.valor}», sin anexo de traslado firmado.`,
      [lugar.cita, obra.cita],
      { tipo: 'anexo', resumen: `Anexo de traslado a ${obra.valor}.` },
    )
  }
}
