import { normalizar } from './texto'

// Qué mensajes del chat despiertan al agente. Lo decide el código antes de llamar al modelo: un
// saludo o una coordinación de materiales no gasta nada. Pasan los que le hablan a él, los pedidos
// con plazo, los que pueden traer un dato de salud, que hay que retirar del chat, y los que tocan
// algo que él revisa: gente que entra, trabajo fuera del horario, un pago o un término.

const LE_HABLA = /\bAGENTE\b/
const PEDIDO = /\b(NECESITO|NECESITAMOS|PIDO|PEDIMOS|SOLICITO|SOLICITAMOS|FAVOR|ENVIE|ENVIEN|ENVIAR|MANDE|MANDEN|MANDAR|SUBA|SUBAN|SUBIR|CORRIJA|CORRIJAN|REGULARICE|REGULARICEN|ACTUALICE|ACTUALICEN|ENTREGUE|ENTREGUEN|ENTREGAR)\b/
const PLAZO = /\b(HOY|MANANA|PASADO MANANA|ANTES DEL?|PARA EL|HASTA EL|LUNES|MARTES|MIERCOLES|JUEVES|VIERNES|SABADO|DOMINGO|A LAS \d{1,2}|\d{1,2}:\d{2}|\d{1,2} DE [A-Z]+|\d{1,2}\/\d{1,2}|EN \d+ (HORAS|DIAS)|ESTA SEMANA|FIN DE MES|URGENTE)\b/
const SALUD = /\b(DIAGNOSTIC\w*|ENFERMEDAD|ENFERM[OA]S?|LICENCIA MEDICA|COVID|CANCER|DIABET\w*|DEPRESION|EMBARAZ\w*|HOSPITALIZAD\w*|OPERAD[OA]|CIRUGIA|FRACTURA|ESGUINCE|LUMBAGO|TENDINITIS|HERNIA)\b/

// Lo que el agente revisa (agente/instrucciones/15-conversacion.md). Cada tema pide dos señales
// juntas, para que «llegó la pintura» o «el sábado hay partido» no lo despierten.
const GENTE = /\b(TRABAJADOR(ES|A|AS)?|PINTOR(ES|A|AS)?|MAESTR[OA]S?|AYUDANTES?|JORNAL(ES)?|PERSONAS?|GENTE|CUADRILLA)\b/
const ENTRA = /\b(NUEV[OA]S?|ENTRAN?|ENTRAR|ENTRARON|INGRESAN?|INGRESAR|INGRESARON|LLEGAN?|LLEGO CON|TRAIGO|TRAEMOS|SIN CONTRATO)\b/
const FUERA_DE_HORARIO = /\b(SABADOS?|DOMINGOS?|FERIADOS?|HORAS? EXTRAS?|DE NOCHE)\b/
const TRABAJO = /\b(TRABAJ\w*|SEGUIMOS|VENIMOS|VIENEN|TURNOS?)\b/
const PAPEL_DE_PAGO = /\b(ESTADOS? DE PAGO|F30(-?1)?|COTIZACION(ES)?)\b/
const PAGAR = /\b(PAG\w*|CURS\w*|FACTUR\w*|LIBER\w*)\b/
const TERMINO = /\b(DESPID\w*|DESPED\w*|DESVINCUL\w*|FINIQUIT\w*|RENUNCI\w*)\b/

export type PorQueDespierta = 'le_hablan' | 'pedido_con_plazo' | 'dato_de_salud' | 'ingreso' | 'jornada' | 'pago' | 'termino' | null

export function despiertaAlAgente(texto: string): PorQueDespierta {
  const t = normalizar(texto)
  if (LE_HABLA.test(t)) return 'le_hablan'
  if (SALUD.test(t)) return 'dato_de_salud'
  if (PEDIDO.test(t) && PLAZO.test(t)) return 'pedido_con_plazo'
  if (GENTE.test(t) && ENTRA.test(t)) return 'ingreso'
  if (FUERA_DE_HORARIO.test(t) && TRABAJO.test(t)) return 'jornada'
  if (PAPEL_DE_PAGO.test(t) && PAGAR.test(t)) return 'pago'
  if (TERMINO.test(t)) return 'termino'
  return null
}
