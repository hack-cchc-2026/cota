import { contieneFrase, esFecha } from '../lib/reglas'
import type { FichaTrabajador, LecturaDeTrabajador } from '../lib/tipos'

const EDAD_MINIMA = 18
const TITULOS = {
  examen_altura: 'Examen de altura física',
  permiso_trabajo: 'Permiso de trabajo',
} as const

/** De un certificado de antecedentes no se guarda nada: lo ve una persona, caso a caso. */
export const ANTECEDENTES: FichaTrabajador = {
  tipo: 'otro',
  titulo: 'Certificado de antecedentes. No se revisa ni es un documento de ingreso.',
  datos: [],
  firmas: [],
  ilegibles: [],
}

export const sonAntecedentes = (nombre: string) => contieneFrase(nombre, 'antecedentes')

/**
 * Lo único que sale del lector. La fecha de nacimiento, la nacionalidad, el tipo de identificación y
 * el detalle de un examen o de un permiso se usan aquí y se pierden: nadie más los ve ni se guardan.
 */
export function resguardar(lectura: LecturaDeTrabajador, hoy: string): FichaTrabajador {
  const { nacimiento, identificacion, acredita, ...ficha } = lectura
  if (acredita.tipo === 'antecedentes') return ANTECEDENTES

  // El nombre y el RUT suelen ir en la misma frase que la nacionalidad o el nacimiento.
  const datos = ficha.datos.map((dato) =>
    (dato.campo === 'trabajador_rut' || dato.campo === 'trabajador_nombre') &&
    dato.texto.includes(dato.valor)
      ? { ...dato, texto: dato.valor }
      : dato,
  )
  const fecha = (campo: string) => datos.find((d) => d.campo === campo && esFecha(d.valor))?.valor
  const alEmpezar = fecha('fecha_inicio') ?? fecha('fecha_documento') ?? hoy
  const personales = {
    ...(esFecha(nacimiento) && { cumpleEdadMinima: cumpleanos(nacimiento) <= alEmpezar }),
    ...(identificacion === 'pasaporte_o_rut_provisorio' && { exigePermiso: true }),
  }
  if (acredita.tipo === 'ninguno') return { ...ficha, datos, ...personales }
  return {
    ...ficha,
    ...personales,
    titulo: TITULOS[acredita.tipo],
    datos: datos.filter((d) => d.campo === 'trabajador_rut' || d.campo === 'trabajador_nombre'),
    acredita: { ...acredita, tipo: acredita.tipo },
  }
}

/** El día en que cumple la edad mínima. Las fechas AAAA-MM-DD se comparan como texto. */
function cumpleanos(nacimiento: string): string {
  return `${Number(nacimiento.slice(0, 4)) + EDAD_MINIMA}${nacimiento.slice(4)}`
}
