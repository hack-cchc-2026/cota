import type {
  ClasificacionDeArchivo,
  FichaTrabajador,
  ResultadoDeCarpeta,
  TrabajadorDeLaCarpeta,
} from '../tipos'
import { fechaConAno } from './fechas'
import { codigoDePapel, PAPELES_EXIGIDOS } from './legajo'
import { formatearRut } from './rut'
import { normalizar } from './texto'

// Ordenar una carpeta mezclada es código: el lector ya dijo qué es cada archivo y qué RUT y nombre
// trae, con su cita. Aquí se decide de quién es, qué le falta a cada uno y qué se le dice.

/** Un trabajador del contrato marco. Sin RUT cargado, solo se le reconoce por el nombre. */
export type EnLaLista = { asignacionId: string; nombre: string; rut: string | null }

const CONTRATO = 'contrato_trabajo'
const EXIGIDOS = PAPELES_EXIGIDOS.map((p) => codigoDePapel(p.formas[0]!)!)

const NOMBRE_DEL_PAPEL: Record<string, string> = {
  contrato_trabajo: 'el contrato de trabajo',
  derecho_a_saber: 'el derecho a saber',
  elementos_de_proteccion_personal: 'la entrega de EPP',
  reglamento_interno: 'el reglamento interno',
  examen_altura: 'el examen de altura',
}
const nombreDelPapel = (codigo: string) => NOMBRE_DEL_PAPEL[codigo] ?? codigo.replaceAll('_', ' ')

function enLista(cosas: string[]): string {
  if (cosas.length <= 1) return cosas.join('')
  return `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1)}`
}

const palabras = (nombre: string) => normalizar(nombre).split(' ').filter((p) => p.length > 1)

/** «Marcela Tapia» es «Marcela Ivonne Tapia Rojas»: todas las palabras del más corto están en el otro. */
export function mismoNombre(a: string, b: string): boolean {
  const [corto, largo] = [palabras(a), palabras(b)].sort((x, y) => x.length - y.length)
  return corto!.length >= 2 && corto!.every((p) => largo!.includes(p))
}

/** Qué es el archivo y de quién, a partir de lo que leyó el lector. */
export function clasificarArchivo(ficha: FichaTrabajador, lista: EnLaLista[]): ClasificacionDeArchivo {
  const papelPorTitulo = codigoDePapel(ficha.titulo)
  const papel =
    ficha.acredita?.tipo === 'examen_altura'
      ? 'examen_altura'
      : ficha.tipo === 'contrato_trabajo' || ficha.tipo === 'anexo'
        ? null
        : papelPorTitulo
  const tipo =
    ficha.tipo === 'contrato_trabajo' || ficha.tipo === 'anexo'
      ? ficha.tipo
      : papel
        ? 'papel_legajo'
        : 'otro'
  const comun = { tipo, papel } as const
  const rutLeido = ficha.datos.find((d) => d.campo === 'trabajador_rut')
  const nombreLeido = ficha.datos.find((d) => d.campo === 'trabajador_nombre')
  const rut = rutLeido ? formatearRut(rutLeido.valor) : null

  if (rut && rutLeido) {
    const cita = { pagina: rutLeido.pagina, texto: rutLeido.texto }
    const suyo = lista.find((t) => t.rut !== null && formatearRut(t.rut) === rut)
    if (suyo) {
      return { ...comun, asignacionId: suyo.asignacionId, trabajadorNuevo: null, cita, motivo: `Trae el RUT ${rut}, que es de ${suyo.nombre}.` }
    }
    const nombre = nombreLeido?.valor.trim() || `RUT ${rut}`
    return {
      ...comun,
      asignacionId: null,
      trabajadorNuevo: { nombre, rut },
      cita,
      motivo: `Es de ${nombre}, RUT ${rut}, que no está en la lista de este contrato.`,
    }
  }
  if (nombreLeido) {
    const cita = { pagina: nombreLeido.pagina, texto: nombreLeido.texto }
    const parecidos = lista.filter((t) => mismoNombre(t.nombre, nombreLeido.valor))
    if (parecidos.length === 1) {
      return {
        ...comun,
        asignacionId: parecidos[0]!.asignacionId,
        trabajadorNuevo: null,
        cita,
        motivo: `No trae un RUT válido; el nombre ${nombreLeido.valor} coincide solo con ${parecidos[0]!.nombre}.`,
      }
    }
    return {
      ...comun,
      asignacionId: null,
      trabajadorNuevo: null,
      cita,
      motivo:
        parecidos.length > 1
          ? `No trae un RUT válido y el nombre ${nombreLeido.valor} calza con más de una persona de la lista.`
          : `No trae un RUT válido y nadie de la lista se llama ${nombreLeido.valor}.`,
    }
  }
  return {
    ...comun,
    asignacionId: null,
    trabajadorNuevo: null,
    cita: null,
    motivo: `No nombra a ningún trabajador: es «${ficha.titulo}».`,
  }
}

export type ArchivoOrdenado = {
  documentoId: string
  clasificacion: ClasificacionDeArchivo
  ficha: FichaTrabajador | null
}

/** El legajo de cada trabajador que apareció en la carpeta, lo que le falta y qué se le dice. */
export function resumirCarpeta({
  hoy,
  archivos,
  lista,
  veredictos,
}: {
  hoy: string
  archivos: ArchivoOrdenado[]
  lista: EnLaLista[]
  /** El veredicto de la revisión normal, por asignación, cuando ya corrió. */
  veredictos: Map<string, { estado: 'apto' | 'observado' | 'no_apto'; razon: string | null }>
}): ResultadoDeCarpeta {
  const grupos = new Map<string, { quien: Omit<TrabajadorDeLaCarpeta, 'documentos' | 'faltan' | 'vencidos' | 'listoParaIngresar' | 'veredicto' | 'resumen'>; archivos: ArchivoOrdenado[] }>()
  const sinAsignar: ResultadoDeCarpeta['sinAsignar'] = []
  for (const archivo of archivos) {
    const { asignacionId, trabajadorNuevo, motivo } = archivo.clasificacion
    const deLaLista = asignacionId ? lista.find((t) => t.asignacionId === asignacionId) : undefined
    const clave = deLaLista ? deLaLista.asignacionId : trabajadorNuevo ? `nuevo:${trabajadorNuevo.rut}` : null
    if (!clave) {
      sinAsignar.push({ documentoId: archivo.documentoId, motivo })
      continue
    }
    const grupo = grupos.get(clave) ?? {
      quien: deLaLista
        ? { asignacionId: deLaLista.asignacionId, nombre: deLaLista.nombre, rut: deLaLista.rut ?? '', esNuevo: false }
        : { asignacionId: null, nombre: trabajadorNuevo!.nombre, rut: trabajadorNuevo!.rut, esNuevo: true },
      archivos: [],
    }
    grupo.archivos.push(archivo)
    grupos.set(clave, grupo)
  }

  const trabajadores = [...grupos.values()].map(({ quien, archivos: suyos }): TrabajadorDeLaCarpeta => {
    const tiene = new Set(
      suyos.flatMap(({ clasificacion: c }) => (c.tipo === CONTRATO ? [CONTRATO] : c.papel ? [c.papel] : [])),
    )
    const faltan = [CONTRATO, ...EXIGIDOS].filter((p) => !tiene.has(p))
    const vencidos = suyos.flatMap(({ documentoId, clasificacion, ficha }) => {
      const hasta = ficha?.acredita?.hasta
      return hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta) && hasta < hoy
        ? [{ documentoId, papel: clasificacion.papel ?? ficha.acredita!.tipo, hasta }]
        : []
    })
    const revision = quien.asignacionId ? veredictos.get(quien.asignacionId) : undefined
    const veredicto = revision?.estado ?? null
    const listoParaIngresar = !quien.esNuevo && faltan.length === 0 && vencidos.length === 0 && veredicto === 'apto'

    const orden = [CONTRATO, ...EXIGIDOS, 'examen_altura']
    const enOrden = [...tiene].sort((a, b) => (orden.indexOf(a) + 99) % 99 - (orden.indexOf(b) + 99) % 99)
    const frases = [`Trae ${enLista(enOrden.map(nombreDelPapel)) || 'nada que se pueda usar'}.`]
    if (faltan.length > 0) frases.push(`Falta ${enLista(faltan.map(nombreDelPapel))}.`)
    for (const v of vencidos) frases.push(`${nombreDelPapel(v.papel).replace(/^./, (c) => c.toUpperCase())} venció el ${fechaConAno(v.hasta)}.`)
    if (quien.esNuevo) frases.push('No está en su lista de este contrato. Si es de su gente, se puede agregar desde aquí.')
    else if (!veredicto) frases.push('Todavía no tiene veredicto.')
    else if (listoParaIngresar) frases.push('Queda apto: le propongo su ingreso al administrativo de obra.')
    else frases.push(`Queda ${veredicto === 'no_apto' ? 'no apto' : veredicto}${revision?.razon ? `: ${revision.razon}` : '.'}`)

    return {
      ...quien,
      documentos: suyos.map((a) => a.documentoId),
      faltan,
      vencidos,
      listoParaIngresar,
      veredicto,
      resumen: frases.join(' '),
    }
  })

  const listos = trabajadores.filter((t) => t.listoParaIngresar).length
  const nuevos = trabajadores.filter((t) => t.esNuevo)
  const pendientes = trabajadores.length - listos - nuevos.length
  const resumen = [
    `Ordené ${archivos.length} archivos: ${trabajadores.length === 1 ? 'una persona' : `${trabajadores.length} personas`}.`,
    `${listos} ${listos === 1 ? 'queda lista' : 'quedan listas'} para proponer su ingreso${pendientes > 0 ? ` y ${pendientes} ${pendientes === 1 ? 'tiene' : 'tienen'} algo pendiente` : ''}.`,
    nuevos.length > 0
      ? `Encontré papeles de ${enLista(nuevos.map((t) => t.nombre))}, que no ${nuevos.length === 1 ? 'está' : 'están'} en su lista: le propongo agregar${nuevos.length === 1 ? ' a esa persona' : ' a esas personas'}.`
      : '',
    sinAsignar.length > 0
      ? sinAsignar.length === 1
        ? 'Un archivo no supe de quién es.'
        : `${sinAsignar.length} archivos no supe de quién son.`
      : '',
  ]
  return { trabajadores, sinAsignar, resumen: resumen.filter(Boolean).join(' ') }
}
