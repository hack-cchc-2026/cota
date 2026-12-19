import { registrarVeredicto, redactarDocumento } from './dictaminar'
import { enviarAviso, escalar } from './avisar'
import {
  aplicarReglas,
  correccionesDeLaObra,
  leerDocumentos,
  legajoDelTrabajador,
  reglasDelContratoMarco,
} from './consultar'
import { proponerIngreso } from './proponer'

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
