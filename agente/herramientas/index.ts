import { registrarVeredicto, redactarDocumento } from './dictaminar'
import { enviarAviso, escalar, recordar } from './avisar'
import {
  aplicarReglas,
  correccionesDeLaObra,
  leerDocumentos,
  legajoDelTrabajador,
  reglasDelContratoMarco,
} from './consultar'
import { registrarCruce } from './cruce'
import { proponerIngreso } from './proponer'
import { proponerRetencion } from './retener'

export const HERRAMIENTAS = [
  leerDocumentos,
  reglasDelContratoMarco,
  legajoDelTrabajador,
  correccionesDeLaObra,
  aplicarReglas,
  registrarVeredicto,
  redactarDocumento,
  enviarAviso,
  escalar,
  proponerIngreso,
]

export const HERRAMIENTAS_DEL_DIA = [
  registrarCruce,
  legajoDelTrabajador,
  correccionesDeLaObra,
  redactarDocumento,
  enviarAviso,
  escalar,
]

export const HERRAMIENTAS_DEL_PLAZO = { recordar: [recordar], escalar: [escalar] }

export const HERRAMIENTAS_DEL_MES = [enviarAviso, escalar, proponerRetencion]
