import { normalizar } from './texto'

// Qué mensajes del chat despiertan al agente. Lo decide el código antes de llamar al modelo: un
// saludo o una coordinación de materiales no gasta nada. Pasan los que le hablan a él, los pedidos
// con plazo y los que pueden traer un dato de salud, que hay que retirar del chat.

const LE_HABLA = /\bAGENTE\b/
const PEDIDO = /\b(NECESITO|NECESITAMOS|PIDO|PEDIMOS|SOLICITO|SOLICITAMOS|FAVOR|ENVIE|ENVIEN|ENVIAR|MANDE|MANDEN|MANDAR|SUBA|SUBAN|SUBIR|CORRIJA|CORRIJAN|REGULARICE|REGULARICEN|ACTUALICE|ACTUALICEN|ENTREGUE|ENTREGUEN|ENTREGAR)\b/
const PLAZO = /\b(HOY|MANANA|PASADO MANANA|ANTES DEL?|PARA EL|HASTA EL|LUNES|MARTES|MIERCOLES|JUEVES|VIERNES|SABADO|DOMINGO|A LAS \d{1,2}|\d{1,2}:\d{2}|\d{1,2} DE [A-Z]+|\d{1,2}\/\d{1,2}|EN \d+ (HORAS|DIAS)|ESTA SEMANA|FIN DE MES|URGENTE)\b/
const SALUD = /\b(DIAGNOSTIC\w*|ENFERMEDAD|ENFERM[OA]S?|LICENCIA MEDICA|COVID|CANCER|DIABET\w*|DEPRESION|EMBARAZ\w*|HOSPITALIZAD\w*|OPERAD[OA]|CIRUGIA|FRACTURA|ESGUINCE|LUMBAGO|TENDINITIS|HERNIA)\b/

export type PorQueDespierta = 'le_hablan' | 'pedido_con_plazo' | 'dato_de_salud' | null

export function despiertaAlAgente(texto: string): PorQueDespierta {
  const t = normalizar(texto)
  if (LE_HABLA.test(t)) return 'le_hablan'
  if (SALUD.test(t)) return 'dato_de_salud'
  if (PEDIDO.test(t) && PLAZO.test(t)) return 'pedido_con_plazo'
  return null
}
