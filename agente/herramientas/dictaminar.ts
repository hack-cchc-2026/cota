import { z } from 'zod'
import { db } from '../../lib/db'
import { estadoSegun, ordenarBorrador } from '../../lib/reglas'
import { buscarAsignacion, ErrorDeHerramienta } from '../contexto'
import { soloLoNecesario } from '../datos-personales'
import { evaluar } from '../evaluar'
import { problemasDe, reunirHallazgos } from '../juicio'
import { definir } from './definir'

export const registrarVeredicto = definir({
  nombre: 'registrar_veredicto',
  descripcion:
    'Guarda el veredicto de un trabajador. El estado lo calcula el código: el hallazgo más grave manda. Los hallazgos de las reglas fijas entran solos; entrega un juicio por cada pendiente y cualquier otra observación tuya. Cada cita se copia de una ficha, con su documento y su página; si no existe, se rechaza.',
  entrada: z.object({
    asignacionId: z.string(),
    razon: z
      .string()
      .describe('Una o dos frases para el administrativo de obra, sin jerga ni identificadores'),
    juicios: z.array(
      z.object({
        regla: z.string().describe('La regla del pendiente, o un nombre corto si es otra'),
        conclusion: z.enum(['cumple', 'observado', 'no_apto']),
        descripcion: z.string(),
        citas: z.array(z.object({ documentoId: z.string(), pagina: z.int(), texto: z.string() })),
      }),
    ),
  }),
  async ejecutar({ asignacionId, razon, juicios }, contexto) {
    const { ingreso } = await buscarAsignacion(contexto, asignacionId)
    const { resultado, fichas, contrato } = await evaluar(contexto, asignacionId)
    const problemas = problemasDe(juicios, resultado, fichas)
    if (problemas.length > 0) throw new ErrorDeHerramienta(problemas.join('\n'))

    soloLoNecesario([razon, ...juicios.filter((j) => j.conclusion !== 'cumple').map((j) => j.descripcion)])

    const hallazgos = reunirHallazgos(juicios, resultado)
    const veredicto = estadoSegun(hallazgos)
    const ahora = new Date()
    const deEsteCruce = { asignacionId, cruce: 'papel_papel' as const }

    await db.$transaction([
      // Si el evento se reintenta, sus borradores y hallazgos se reemplazan; los hallazgos de
      // eventos anteriores quedan resueltos.
      db.documento.deleteMany({
        where: {
          asignacionId,
          origen: 'redactado',
          enviadoAFirmaEn: null,
          firmas: { none: {} },
          arreglaHallazgos: { some: { eventoId: contexto.evento.id } },
        },
      }),
      db.hallazgo.deleteMany({ where: { ...deEsteCruce, eventoId: contexto.evento.id } }),
      db.hallazgo.updateMany({
        where: { ...deEsteCruce, estado: 'abierto' },
        data: { estado: 'resuelto', resueltoEn: ahora },
      }),
      db.hallazgo.createMany({
        data: hallazgos.map((h) => ({
          ...deEsteCruce,
          obraId: contexto.marco.obraId,
          contratoMarcoId: contexto.marco.id,
          eventoId: contexto.evento.id,
          regla: h.regla,
          gravedad: h.gravedad,
          descripcion: h.descripcion,
          origen: h.origen,
          evidencias: h.evidencias,
          arregloTipo: h.arreglo?.tipo,
          arregloResumen: h.arreglo?.resumen,
        })),
      }),
      db.asignacion.update({
        where: { id: asignacionId },
        data: {
          veredicto,
          veredictoRazon: razon,
          veredictoEn: ahora,
          funcion: contrato?.ficha.datos.find((d) => d.campo === 'funcion')?.valor,
        },
      }),
    ])
    contexto.dictaminadas.add(asignacionId)
    // Alguien que ya trabaja en la obra sin estar en regla no espera ningún plazo.
    const avisarHoy =
      ingreso === 'aprobado' && veredicto !== 'apto'
        ? 'Su ingreso ya está aprobado'
        : // No tiene arreglo: el contratista no lo puede resolver.
          hallazgos.some((h) => h.regla === 'edad_minima')
          ? 'No se arregla con un documento'
          : null
    if (avisarHoy) contexto.porAvisar.add('mandante')
    return {
      veredicto,
      ...(avisarHoy && { nota: `${avisarHoy}: avisa hoy al administrador de obra con escalar.` }),
      hallazgos: hallazgos.map(({ regla, gravedad, descripcion, arreglo }) => ({
        regla,
        gravedad,
        descripcion,
        arreglo: arreglo?.resumen ?? null,
      })),
    }
  },
})

const TIPO_DE_DOCUMENTO = {
  anexo: 'anexo',
  contrato_corregido: 'contrato_trabajo',
  carta: 'otro',
} as const

export const redactarDocumento = definir({
  nombre: 'redactar_documento',
  descripcion:
    'Guarda un borrador que arregla uno o más hallazgos ya registrados: un anexo, un contrato corregido o una carta. El texto va completo y listo para firmar. Es un borrador: no se envía ni se firma solo.',
  entrada: z.object({
    asignacionId: z.string(),
    tipo: z.enum(['anexo', 'contrato_corregido', 'carta']),
    nombre: z.string(),
    texto: z.string(),
    reglas: z.array(z.string()).describe('Las reglas de los hallazgos que arregla'),
  }),
  async ejecutar({ asignacionId, tipo, nombre, texto: escrito, reglas }, contexto) {
    const texto = ordenarBorrador(escrito)
    await buscarAsignacion(contexto, asignacionId)
    const hallazgos = await db.hallazgo.findMany({
      where: { asignacionId, eventoId: contexto.evento.id, regla: { in: reglas } },
    })
    if (hallazgos.length === 0) {
      throw new ErrorDeHerramienta('No hay hallazgos registrados con esas reglas.')
    }

    const { id } = await db.documento.create({
      data: {
        obraId: contexto.marco.obraId,
        contratoMarcoId: contexto.marco.id,
        asignacionId,
        tipo: TIPO_DE_DOCUMENTO[tipo],
        origen: 'redactado',
        nombre,
        texto,
      },
    })
    await db.hallazgo.updateMany({
      where: { id: { in: hallazgos.map((h) => h.id) } },
      data: { arregloTipo: tipo, arregloResumen: nombre, arregloDocumentoId: id },
    })
    return { documentoId: id }
  },
})
