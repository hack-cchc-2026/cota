import Anthropic from '@anthropic-ai/sdk'
import { db } from '../lib/db'
import {
  cambiosDelMarco,
  esFecha,
  fechaConAno,
  reunirMarco,
  revisarMarco,
  type CambioDelMarco,
  type ResultadoDeReglas,
} from '../lib/reglas'
import type { CampoDeMarco, ReglasDelMarco } from '../lib/tipos'
import { ErrorDeHerramienta, type Contexto } from './contexto'
import { evaluar } from './evaluar'
import { fichaDeMarco, marcoLeido } from './lecturas'

// Lo que pasa cuando llega el contrato marco o un anexo, de agente/instrucciones/01-contrato-base.md.
// Extraer y comprobar no necesita decisiones: lo hace el código.

/** Si falla la API, falla el evento y se reintenta. Un archivo malo hay que pedirlo de nuevo. */
export const esDelArchivo = (error: unknown) =>
  !(error instanceof Anthropic.APIError) || error instanceof Anthropic.BadRequestError

type Lectura = {
  documentoId: string
  /** Lo que cambió para los trabajadores, si ya había reglas. */
  cambios: CambioDelMarco[]
  antes: { documentoId: string; ficha: ReglasDelMarco } | null
}

/** Lee el documento y les cuenta a las partes qué reglas salieron. null si no cambia las reglas. */
export async function recibirMarco(
  contexto: Contexto,
  documentoId: string,
): Promise<Lectura | null> {
  const { marco } = contexto
  const documento = await db.documento.findFirst({
    where: { id: documentoId, contratoMarcoId: marco.id, asignacionId: null, tipo: 'contrato_marco' },
  })
  if (!documento) throw new Error('El contrato marco no existe o no es de este contratista.')

  const { obra, contratista } = marco
  const deQuien = `${contratista.razonSocial} en ${obra.nombre}`
  let ficha
  try {
    ficha = await fichaDeMarco(documento, marco.id)
  } catch (error) {
    if (!esDelArchivo(error)) throw error
    console.error(`No se pudo leer el contrato marco ${documentoId}:`, error)
    await avisar(contexto, 'mandante', {
      asunto: `No se pudo leer el contrato de ${deQuien}`,
      texto: `El archivo que subió como contrato con ${deQuien} no se puede leer. Súbalo de nuevo, en PDF o en fotos nítidas y completas. Mientras tanto no cambia ninguna regla.`,
    })
    return null
  }

  const leidos = await marcoLeido(marco.id)
  const antes = reunirMarco(leidos.filter((l) => l.documentoId !== documentoId))
  const ahora = reunirMarco(leidos)
  const esAnexo = ficha.tipo === 'anexo'
  if (ficha.tipo !== 'contrato_marco' && !esAnexo) {
    await avisar(contexto, 'mandante', {
      asunto: `El archivo no es el contrato de ${deQuien}`,
      texto: `El archivo que subió como contrato con ${deQuien} dice «${ficha.titulo}» y no parece el contrato ni un anexo. Revise si es el archivo correcto. Mientras tanto no cambia ninguna regla.`,
    })
    return null
  }
  if (esAnexo && !ahora?.ficha.datos.some((d) => d.documentoId === documentoId)) {
    const motivo = !ahora
      ? 'todavía no está el contrato que modifica. Súbalo completo'
      : ficha.datos.length === 0
        ? 'no se alcanza a ver qué dato del contrato cambia. Revise si está completo'
        : 'no tiene la firma de las dos partes. Suba el anexo firmado'
    await avisar(contexto, 'mandante', {
      asunto: `El anexo de ${deQuien} todavía no rige`,
      texto: `Leí el anexo del contrato con ${deQuien}, pero ${motivo}. Mientras tanto no cambia ninguna regla.`,
    })
    return null
  }
  if (!ahora) throw new Error('El contrato marco se leyó, pero no quedó vigente.')

  const cambios = antes ? cambiosDelMarco(antes.ficha, ahora.ficha) : []
  const problemas = revisarMarco(ahora.ficha, {
    obra: obra.nombre,
    mandanteRut: obra.mandante.rut,
    contratistaRut: contratista.rut,
  })
  const resumen = antes && esAnexo ? contarCambios(cambios) : contarReglas(ahora.ficha)
  const papel = esAnexo ? 'el anexo del contrato' : 'el contrato'
  await avisar(contexto, 'mandante', {
    asunto: problemas.length
      ? `Faltan datos en el contrato de ${deQuien}`
      : `Contrato leído: ${deQuien}`,
    texto: [
      `Ya leí ${papel} con ${deQuien}.`,
      resumen,
      ...(problemas.length
        ? [
            `Hay que resolver esto:\n${problemas.map((p) => `- ${p.texto}`).join('\n')}`,
            'Si un dato está en un anexo, súbalo. Si el archivo no corresponde, suba el correcto. Después revise las reglas, cada una con su cita, y confírmelas.',
          ]
        : ['Revise las reglas, cada una con su cita, y confírmelas.']),
    ].join('\n\n'),
  })
  // Si el contrato no es de este contratista o le faltan firmas, primero lo aclara la constructora.
  if (!problemas.some((p) => p.clase === 'ajeno' || p.clase === 'firma')) {
    await avisar(contexto, 'contratista', {
      asunto: `${esAnexo ? 'Cambios en el' : 'Reglas del'} contrato de ${obra.nombre}`,
      texto: [
        `Hola. Ya leí ${papel} de ${contratista.razonSocial} con ${obra.mandante.razonSocial} para ${obra.nombre}.`,
        resumen,
        'Con estas reglas se revisa a cada trabajador. Mírelas y confirme si están correctas. Si no está de acuerdo con alguna, dígaselo al administrador de obra.',
      ].join('\n\n'),
    })
  }
  return { documentoId, cambios, antes }
}

const A_LA_VISTA = [
  ['faena', 'Faena'],
  ['horario_obra', 'Horario de la obra'],
] as const satisfies [CampoDeMarco, string][]

const legible = (valor: string | null) =>
  valor === null ? 'sin dato' : esFecha(valor) ? fechaConAno(valor) : valor

function contarReglas({ datos }: ReglasDelMarco): string {
  const valor = (campo: CampoDeMarco) => datos.find((d) => d.campo === campo)?.valor
  const [inicio, termino] = [valor('fecha_inicio'), valor('fecha_termino')]
  return [
    ...A_LA_VISTA.flatMap(([campo, nombre]) => (valor(campo) ? [`- ${nombre}: ${valor(campo)}`] : [])),
    ...(inicio && termino ? [`- Plazo: del ${legible(inicio)} al ${legible(termino)}`] : []),
  ].join('\n')
}

function contarCambios(cambios: CambioDelMarco[]): string {
  if (cambios.length === 0) return 'No cambia las reglas con que se revisa a los trabajadores.'
  const lineas = cambios.map(
    ({ nombre, antes, ahora }) => `- Cambia ${nombre}: antes, ${legible(antes)}; ahora, ${legible(ahora)}`,
  )
  return lineas.join('\n')
}

async function avisar(
  { evento, marco }: Contexto,
  para: 'mandante' | 'contratista',
  mensaje: { asunto: string; texto: string },
) {
  const clave = `${evento.id}:contrato-marco:${para}`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      ...mensaje,
      clave,
      tipo: 'aviso',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      eventoId: evento.id,
      paraEmpresaId: para === 'mandante' ? marco.obra.mandanteId : marco.contratistaId,
    },
  })
}

/** Para comparar dos revisiones sin mirar de qué archivo salió cada cita. */
const enLimpio = ({ hallazgos, pendientes, notas }: ResultadoDeReglas) =>
  JSON.stringify([
    hallazgos.map((h) => [h.regla, h.gravedad, h.descripcion]),
    pendientes.map((p) => [p.regla, p.pregunta, p.evidencias.map((e) => e.texto)]),
    notas,
  ])

/** A quiénes hay que revisar otra vez: a los que el código mide distinto con las reglas nuevas. */
export async function afectados(contexto: Contexto, { antes, cambios }: Lectura) {
  if (!antes || cambios.length === 0) return []
  const revisadas = await db.asignacion.findMany({
    where: {
      contratoMarcoId: contexto.marco.id,
      veredictoEn: { not: null },
      ingreso: { not: 'rechazado' },
    },
    include: { trabajador: true },
  })
  const cambiaElAlcance = cambios.some((c) => c.campo === 'alcance_faena')
  const distintas = await Promise.all(
    revisadas.map(async ({ id }) => {
      const medidas = await Promise.all([
        evaluar(contexto, id, antes),
        evaluar(contexto, id),
      ]).catch((error) => {
        // Le llegó un papel que todavía no se lee: su propio evento lo revisa con las reglas nuevas.
        if (error instanceof ErrorDeHerramienta) return null
        throw error
      })
      if (!medidas) return false
      const [viejo, nuevo] = medidas
      return (
        enLimpio(viejo.resultado) !== enLimpio(nuevo.resultado) ||
        (cambiaElAlcance &&
          nuevo.resultado.pendientes.some((p) => p.regla === 'funcion_cubre_faena'))
      )
    }),
  )
  return revisadas.filter((_, i) => distintas[i])
}
