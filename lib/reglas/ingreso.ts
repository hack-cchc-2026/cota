// En qué espera está el ingreso de un trabajador y a quién hay que recordárselo. Entre el enlace y la
// puerta hay cinco esperas en que nadie más avisa, y la persona puede quedar parada sin saber por qué.

export const ESPERAS = [
  /** Se le creó el enlace y todavía no manda sus datos. */
  'enlace_sin_completar',
  /** Mandó su solicitud y su empleador no responde. */
  'solicitud_sin_responder',
  /** El contrato está redactado y el contratista no lo envía a firma. */
  'contrato_sin_enviar',
  /** El contrato está enviado y el trabajador no lo firma. */
  'contrato_sin_firmar',
] as const
export type Espera = (typeof ESPERAS)[number]

const HORA = 3_600_000
export const HORAS_DE_ESPERA = 24
/** El ingreso por aprobar se avisa al quedar listo y se recuerda a las 2 horas: hay gente parada. */
export const HORAS_PARA_APROBAR = 2

// Nadie recibe un recordatorio de noche.
export const enHorario = (hora: number) => hora >= 8 && hora < 20

export type EstadoDelIngreso = {
  solicitud: { estado: 'invitada' | 'enviada' | 'aceptada' | 'rechazada'; creadaEn: Date; enviadaEn: Date | null } | null
  /** El contrato que redactó el agente y todavía no tiene las dos firmas. */
  borrador: { creadoEn: Date; enviadoAFirmaEn: Date | null } | null
  /** Ya hay un contrato subido o firmado: lo que falte lo dice la revisión. */
  hayContrato: boolean
}

export function esperaDelIngreso({ solicitud, borrador, hayContrato }: EstadoDelIngreso): { espera: Espera; desde: Date } | null {
  if (hayContrato) return null
  if (solicitud?.estado === 'invitada') return { espera: 'enlace_sin_completar', desde: solicitud.creadaEn }
  if (solicitud?.estado === 'enviada') return { espera: 'solicitud_sin_responder', desde: solicitud.enviadaEn ?? solicitud.creadaEn }
  if (solicitud?.estado === 'rechazada' || !borrador) return null
  return borrador.enviadoAFirmaEn
    ? { espera: 'contrato_sin_firmar', desde: borrador.enviadoAFirmaEn }
    : { espera: 'contrato_sin_enviar', desde: borrador.creadoEn }
}

export const vencioLaEspera = (desde: Date, ahora: Date, horas = HORAS_DE_ESPERA) =>
  ahora.getTime() - desde.getTime() >= horas * HORA

export function avisoDeEspera(espera: Espera, nombre: string, desde: string, enPapel: boolean): { asunto: string; texto: string } {
  switch (espera) {
    case 'enlace_sin_completar':
      return {
        asunto: `${nombre} todavía no completa sus datos`,
        texto: `Le creó un enlace a ${nombre} el ${desde} y todavía no manda sus datos. Puede volver a pasárselo desde «Cargar trabajador». Si no tiene teléfono o le cuesta usarlo, ábralo usted con la persona presente.`,
      }
    case 'solicitud_sin_responder':
      return {
        asunto: `${nombre} espera su respuesta`,
        texto: `${nombre} le mandó su solicitud el ${desde} y todavía no tiene respuesta. Acéptela o dígale por qué no sigue, en «Cargar trabajador».`,
      }
    case 'contrato_sin_enviar':
      return {
        asunto: `Falta enviar a firma el contrato de ${nombre}`,
        texto: `Dejé redactado el contrato de ${nombre} el ${desde}. Falta que complete lo que está en blanco y lo envíe a firma. Sin el contrato firmado no puede entrar a la obra.`,
      }
    case 'contrato_sin_firmar':
      return {
        asunto: `${nombre} todavía no firma su contrato`,
        texto: `${enPapel ? `${nombre} eligió firmar en papel.` : `El contrato de ${nombre} está para firmar desde el ${desde}. Si prefiere no hacerlo desde el teléfono, puede firmar en papel.`} Para eso, imprima el contrato, fírmenlo los dos y suba una foto a su carpeta. Firmar en papel no le quita el ingreso.`,
      }
  }
}

export function avisoPorAprobar(personas: { nombre: string; contratista: string }[], obra: string, recordar: boolean): { asunto: string; texto: string } {
  const una = personas.length === 1
  const quienes = una ? personas[0]!.nombre : `${personas.length} personas`
  return {
    asunto: `${recordar ? 'Sigue pendiente: ' : ''}${una ? `${quienes} espera` : `${quienes} esperan`} que se apruebe su ingreso`,
    texto: [
      `${una ? 'Esta persona tiene' : 'Estas personas tienen'} sus documentos revisados y sin observaciones. Para entrar a ${obra} solo falta que el administrativo de obra apruebe su ingreso:`,
      ...personas.map((p) => `- ${p.nombre} (${p.contratista})`),
      ...(recordar ? ['Si llegan a la portería antes de la aprobación, no van a poder entrar.'] : []),
    ].join('\n'),
  }
}
