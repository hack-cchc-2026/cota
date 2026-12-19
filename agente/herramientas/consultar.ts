import { z } from 'zod'
import { db } from '../../lib/db'
import { REGLA_DE_LA_EMPRESA } from '../../lib/reglas'
import { buscarAsignacion, ErrorDeHerramienta, type Contexto } from '../contexto'
import { evaluar } from '../evaluar'
import { fichaDeTrabajador, reglasDelMarco } from '../lecturas'
import { esDelArchivo } from '../modelo'
import { definir } from './definir'

export const leerDocumentos = definir({
  nombre: 'leer_documentos',
  descripcion:
    'Lee documentos de los trabajadores y devuelve la ficha de cada uno, con la página y el texto de donde salió cada dato. Pide todos los que necesites en una sola llamada: se leen en paralelo.',
  entrada: z.object({ documentoIds: z.array(z.string()) }),
  async ejecutar({ documentoIds }, contexto) {
    const documentos = await db.documento.findMany({
      where: {
        id: { in: documentoIds },
        origen: 'subido',
        asignacion: { contratoMarcoId: contexto.marco.id },
      },
    })
    return Promise.all(
      documentoIds.map(async (documentoId) => {
        const documento = documentos.find((d) => d.id === documentoId)
        if (!documento) return { documentoId, error: 'No existe ese documento.' }
        try {
          return { documentoId, ficha: await fichaDeTrabajador(documento) }
        } catch (error) {
          if (!esDelArchivo(error)) throw error
          console.error(`No se pudo leer el documento ${documentoId}:`, error)
          contexto.ilegibles.add(documentoId)
          return { documentoId, error: 'No se pudo leer el archivo. Hay que pedirlo de nuevo.' }
        }
      }),
    )
  },
})

export const reglasDelContratoMarco = definir({
  nombre: 'reglas_del_contrato_marco',
  descripcion:
    'Devuelve lo que fija el contrato entre la constructora y el contratista: obra, faena, plazo y condiciones, con sus citas. Lo que cambió un anexo trae el documento del anexo.',
  entrada: z.object({}),
  ejecutar: (_, contexto) => reglasDelMarco(contexto),
})

export const legajoDelTrabajador = definir({
  nombre: 'legajo_del_trabajador',
  descripcion:
    'Devuelve los documentos que ya tiene un trabajador y su veredicto anterior, si existe.',
  entrada: z.object({ asignacionId: z.string() }),
  async ejecutar({ asignacionId }, contexto) {
    const asignacion = await buscarAsignacion(contexto, asignacionId)
    return {
      trabajador: asignacion.trabajador.nombre,
      veredictoAnterior: asignacion.veredicto,
      razonAnterior: asignacion.veredictoRazon,
      documentos: asignacion.documentos.map(({ id, nombre, tipo, papel, lectura }) => ({
        documentoId: id,
        nombre,
        tipo,
        papel,
        leido: lectura !== null,
      })),
    }
  },
})

export const correccionesDeLaObra = definir({
  nombre: 'correcciones_de_la_obra',
  descripcion:
    'Devuelve los veredictos que una persona cambió antes en esta obra y por qué, las propuestas que rechazó y las reglas que la constructora pidió respetar siempre. Es el criterio de la obra: tenlo en cuenta en tus juicios y di cuándo lo aplicaste. El motivo de una propuesta rechazada lo lee solo el lado que lo escribió (loLeeSolo): aplícalo, pero no lo cites ni lo cuentes en el texto de la otra parte.',
  entrada: z.object({}),
  async ejecutar(_, { marco }) {
    // Solo las de este contratista: un motivo puede nombrar a trabajadores de otro.
    const correcciones = await db.correccion.findMany({
      where: {
        obraId: marco.obraId,
        retiradaEn: null,
        OR: [
          { asignacion: { contratoMarco: { contratistaId: marco.contratistaId } } },
          // Lo que se rechazó de un caso vale como criterio para los casos del mismo tipo.
          { asignacionId: null, caso: { contratoMarco: { contratistaId: marco.contratistaId } } },
          // Lo que la constructora le dijo al agente que respete siempre.
          { asignacionId: null, casoId: null, regla: REGLA_DE_LA_EMPRESA },
        ],
      },
      include: { caso: { select: { tipo: true } }, usuario: { select: { rol: true } } },
      orderBy: { creadaEn: 'desc' },
      take: 30,
    })
    return correcciones.map(({ id, creadaEn, estadoAnterior, estadoNuevo, regla, caso, motivo, usuario }) => ({
      correccionId: id,
      fecha: creadaEn.toISOString().slice(0, 10),
      ...(regla === REGLA_DE_LA_EMPRESA && !caso
        ? { reglaDeLaEmpresa: true }
        : caso
          ? {
              propuestaRechazadaEnUnCasoDe: caso.tipo,
              regla,
              loLeeSolo: usuario.rol === 'contratista' ? ('el contratista' as const) : ('la constructora' as const),
            }
          : { estadoAnterior, estadoNuevo }),
      motivo,
    }))
  },
})

export const aplicarReglas = definir({
  nombre: 'aplicar_reglas_fijas',
  descripcion:
    'Compara con código los documentos ya leídos de un trabajador contra el contrato marco. Devuelve los hallazgos, que son definitivos, los pendientes, que el código no puede resolver y tienes que juzgar tú, y las notas, que van en la razón del veredicto.',
  entrada: z.object({ asignacionId: z.string() }),
  ejecutar: async ({ asignacionId }, contexto) =>
    (await evaluar(contexto, asignacionId)).resultado,
})

/**
 * Los motivos de las propuestas rechazadas en casos de este contrato marco, con el lado que los
 * escribió. Solo ese lado los lee: el código revisa que no terminen en el texto de la otra parte.
 */
export async function motivosDeUnLado(marco: Contexto['marco']) {
  const filas = await db.correccion.findMany({
    where: { obraId: marco.obraId, casoId: { not: null }, caso: { contratoMarcoId: marco.id } },
    select: { motivo: true, usuario: { select: { rol: true } } },
  })
  return filas.map((f) => ({ motivo: f.motivo, lado: f.usuario.rol === 'contratista' ? ('contratista' as const) : ('mandante' as const) }))
}
