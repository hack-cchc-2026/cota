import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'

const CASOS = path.join(process.cwd(), 'examen', 'casos')
const CONTRATO_MARCO = path.join(process.cwd(), 'contenido', 'obra', 'contrato-marco.md')

export type DocumentoDeCaso = {
  tipo: 'contrato_trabajo' | 'anexo' | 'papel_legajo'
  nombre: string
  texto: string
}

export type Caso = {
  id: string
  esperado: 'apto' | 'observado' | 'no_apto'
  motivo: string
  trabajador: { nombre: string; rut: string }
  documentos: DocumentoDeCaso[]
}

// Sin las marcas de formato: en un documento de verdad no están.
const limpiar = (texto: string) => texto.replaceAll('**', '').trim()

function seccion(texto: string, titulo: string): string {
  const desde = texto.split(`\n## ${titulo}\n`)[1]
  if (desde === undefined) throw new Error(`Falta la sección «${titulo}».`)
  return desde.split(/\n## /)[0]!
}

function encontrar(texto: string, patron: RegExp, que: string): string[] {
  const partes = texto.match(patron)
  if (!partes) throw new Error(`No se encuentra ${que}.`)
  return partes.slice(1)
}

function contenidoDe(papel: string): string {
  if (/protección personal/i.test(papel)) {
    return 'casco, lentes, guantes, zapatos de seguridad, arnés y respirador para pintura'
  }
  if (/reglamento/i.test(papel)) return 'un ejemplar del reglamento interno'
  return 'información de los riesgos de la faena de pintura (caídas de altura, solventes y polvo de lijado) y de cómo prevenirlos'
}

/**
 * Al agente le llegan solo los documentos, nunca el resto del caso. El caso dice qué papeles del
 * legajo hay y si están firmados, pero no trae su texto: se arma uno mínimo.
 */
export function leerCaso(id: string, crudo: string): Caso {
  const texto = crudo.replaceAll('\r\n', '\n')
  const [esperado] = encontrar(texto, /^esperado: (\S+)/m, 'el veredicto esperado')
  const [motivo] = encontrar(texto, /^motivo: (.+)/m, 'el motivo')
  const [nombre, rut] = encontrar(texto, /^Trabajador: (.+?), RUT ([\d.]+-[\dkK])/m, 'el trabajador')

  const principales = seccion(texto, 'Documentos')
    .split(/^### /m)
    .slice(1)
    .map((parte): DocumentoDeCaso => {
      const nombre = parte.split('\n')[0]!.trim()
      return {
        tipo: /^anexo/i.test(nombre) ? 'anexo' : 'contrato_trabajo',
        nombre,
        texto: limpiar(parte),
      }
    })
  const [fecha] = encontrar(principales.at(-1)!.texto, /^En .+?, a (\d+ de \w+ de \d{4})/m, 'la fecha')

  const papeles = limpiar(seccion(texto, 'Papeles del legajo'))
    .split('\n')
    .filter((linea) => linea.startsWith('- '))
    .map((linea) => encontrar(linea, /^- (.+): (.+)$/, `el estado de «${linea}»`))
    .filter(([, estado]) => !/^falta/i.test(estado!))
    .map(([papel, estado]): DocumentoDeCaso => {
      const firma = /^firmado/i.test(estado!) ? `[firmado] ${nombre}` : '[sin firma]'
      return {
        tipo: 'papel_legajo',
        nombre: papel!,
        texto: `${papel}\n\nEmpresa: Pinturas Soto Limitada. Faena: pintura.\nFecha: ${fecha}.\n\nYo, ${nombre}, cédula de identidad ${rut}, declaro haber recibido: ${contenidoDe(papel!)}.\n\nFirma del Trabajador: ${firma}`,
      }
    })

  return {
    id,
    esperado: z.enum(['apto', 'observado', 'no_apto']).parse(esperado),
    motivo: motivo!,
    trabajador: { nombre: nombre!, rut: rut! },
    documentos: [...papeles, ...principales],
  }
}

/** Todos los casos, o solo los que empiezan con alguno de los números pedidos. */
export function cargarCasos(pedidos: string[]): Caso[] {
  return readdirSync(CASOS)
    .filter((archivo) => /^\d+-.*\.md$/.test(archivo))
    .filter((archivo) => pedidos.length === 0 || pedidos.some((p) => archivo.startsWith(p)))
    .sort()
    .map((archivo) => {
      try {
        return leerCaso(archivo.replace(/\.md$/, ''), readFileSync(path.join(CASOS, archivo), 'utf8'))
      } catch (error) {
        throw new Error(`examen/casos/${archivo}: ${(error as Error).message}`)
      }
    })
}

export function cargarContratoMarco(): string {
  const texto = readFileSync(CONTRATO_MARCO, 'utf8').replaceAll('\r\n', '\n')
  return limpiar(texto.replace(/^>.*\n/gm, ''))
}
