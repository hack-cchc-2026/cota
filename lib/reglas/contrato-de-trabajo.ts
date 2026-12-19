import { fechaConAno } from './fechas'

// La maqueta del contrato de trabajo para una obra. Solo escribe lo que ya consta: las partes, el
// lugar, la faena y las fechas del contrato marco. Lo que pone el empleador (cargo, sueldo, jornada,
// fecha de inicio) queda en blanco para que lo complete él. El texto es una propuesta: lo confirma
// el abogado. No lleva previsión, salud ni banco, porque la constructora puede leer el contrato.

const BLANCO = '__________'

export type DatosDelContrato = {
  empresa: { razonSocial: string; rut: string | null }
  trabajador: { nombre: string; rut: string }
  obra: { nombre: string; direccion: string | null; mandante: string }
  faena: string | null
  /** AAAA-MM-DD: el último día del contrato marco. */
  terminoMarco: string | null
  horarioObra: string | null
  cargo: string | null
  sueldo: number | null
  jornada: string | null
}

export const NOMBRE_DEL_CONTRATO = (obra: string) => `Contrato de trabajo para ${obra}`

export function maquetaDelContrato(d: DatosDelContrato): string {
  const lugar = d.obra.direccion ? `${d.obra.nombre}, ubicada en ${d.obra.direccion}` : d.obra.nombre
  return [
    'CONTRATO DE TRABAJO',
    '',
    `Fecha del contrato: ${BLANCO}`,
    '',
    `Empleador: ${d.empresa.razonSocial}, RUT ${d.empresa.rut ?? BLANCO}, representado por ${BLANCO}, con domicilio en ${BLANCO}.`,
    `Trabajador: ${d.trabajador.nombre}, RUT ${d.trabajador.rut}, con domicilio en ${BLANCO}.`,
    '',
    `Primero: Cargo. El trabajador se desempeña como ${d.cargo ?? BLANCO}${d.faena ? `, en la faena de ${d.faena}` : ''}.`,
    '',
    `Segundo: Lugar. Los servicios se prestan en la obra ${lugar}. La empresa principal de la obra es ${d.obra.mandante}.`,
    '',
    `Tercero: Jornada. La jornada de trabajo es ${d.jornada ?? BLANCO}.${d.horarioObra ? ` Tiene que quedar dentro del horario de la obra: ${d.horarioObra}.` : ''}`,
    '',
    `Cuarto: Remuneración. El sueldo base mensual es de $${d.sueldo === null ? BLANCO : d.sueldo.toLocaleString('es-CL')}, antes de los descuentos legales, y se paga el día ${BLANCO} de cada mes.`,
    '',
    `Quinto: Duración. El contrato comienza el ${BLANCO} y termina el ${d.terminoMarco ? fechaConAno(d.terminoMarco) : BLANCO}.`,
    '',
    'Sexto: Cambios. Un cambio de cargo, de lugar, de jornada o de sueldo se escribe en un anexo que firman las dos partes.',
    '',
    'Séptimo: Ejemplares. El trabajador recibe una copia de este contrato.',
  ].join('\n')
}

/** Lo que el contratista tiene que completar, para decírselo en el aviso. */
export function porCompletar(d: DatosDelContrato): string[] {
  return [
    ...(d.cargo ? [] : ['el cargo']),
    ...(d.sueldo === null ? ['el sueldo y su día de pago'] : ['el día de pago']),
    ...(d.jornada ? [] : ['la jornada']),
    d.terminoMarco ? 'las fechas del contrato y de inicio' : 'las fechas del contrato, de inicio y de término',
    'los domicilios',
    'quién representa a su empresa',
  ]
}
