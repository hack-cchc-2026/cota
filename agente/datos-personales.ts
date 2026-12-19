import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Quien } from '../lib/permisos'
import { DatosPersonales, datosDeMas, reglaDeDatos, tablaPara, type DatoPersonal } from '../lib/reglas'
import { ErrorDeHerramienta } from './error'

/** La tabla se lee cada vez: el abogado la corrige sin tocar código. Si está mal escrita, el agente no sigue. */
function tablaDeDatos(): DatoPersonal[] {
  const archivo = path.join(process.cwd(), 'contenido', 'legal', 'datos-personales.json')
  return DatosPersonales.parse(JSON.parse(readFileSync(archivo, 'utf8'))).datos
}

/**
 * La regla de datos personales, para agregar a las instrucciones del modelo. Si se sabe quién va a
 * leer, la tabla es la de su puesto.
 */
export function instruccionesDeDatos(quien?: Quien): string {
  if (quien?.tipo === 'usuario' && quien.rol !== 'contratista') return reglaDeDatos(tablaPara(quien.rol, tablaDeDatos()))
  return reglaDeDatos(tablaDeDatos())
}

const RESERVADO = 'Aquí hay un dato personal del trabajador que la plataforma no entrega a la constructora.'

/**
 * Los hechos con que se responde a una persona, sin lo que no es de su puesto. Se quita antes de
 * llamar al modelo: lo que no le llega no lo puede contar.
 */
export function hechosPara<H extends { texto: string }>(quien: Quien, hechos: H[]): H[] {
  if (quien.tipo !== 'usuario' || quien.rol === 'contratista') return hechos
  const tabla = tablaPara(quien.rol, tablaDeDatos())
  return hechos.map((h) => (datosDeMas(h.texto, tabla).length > 0 ? { ...h, texto: RESERVADO } : h))
}

/**
 * Candado: un texto que lee la constructora no lleva datos del trabajador que no le corresponden. Si
 * los lleva, la herramienta lo rechaza y el modelo lo escribe de nuevo.
 */
export function soloLoNecesario(textos: (string | null | undefined)[], opciones?: { hayDeuda?: boolean }) {
  const deMas = datosDeMas(textos.filter(Boolean).join('\n'), tablaDeDatos(), opciones)
  if (deMas.length === 0) return
  const detalle = deMas.map((d) => `${d.nombre}. Lo que sí puede ir: ${d.recibe}.`).join('\n')
  throw new ErrorDeHerramienta(
    `Lo lee la constructora y lleva datos del trabajador que no le corresponden. Escríbelo de nuevo sin ellos:\n${detalle}`,
  )
}
