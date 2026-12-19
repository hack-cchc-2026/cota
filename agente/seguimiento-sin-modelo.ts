import { db } from '../lib/db'
import { fechaEnChile, fechaLarga, sumarDias } from '../lib/reglas'
import { PropuestaDelCaso } from '../lib/tipos'
import { anotar } from './bucle'
import { ErrorDeHerramienta, type Contexto } from './contexto'
import { darSeguimiento } from './herramientas/casos'
import { situacionesDe } from './situaciones'

type Caso = { id: string; clave: string; titulo: string; propuesta: unknown; pasos: { clave: string | null; creadoEn: Date }[] }

/**
 * Los recordatorios y escalamientos que el modelo no alcanzó a escribir los escribe el código: el
 * paso ya lo decidió el código, así que un caso no se queda quieto porque la API no respondió.
 */
export async function seguirSinModelo(contexto: Contexto, casos: Map<string, Caso>) {
  const estado = situacionesDe(contexto)
  const { marco } = contexto
  const contratista = marco.contratista.razonSocial
  const administrador = await db.usuario.findFirst({
    where: { empresaId: marco.obra.mandanteId, rol: 'administrador_obra' },
    select: { nombre: true },
  })
  const aQuien = administrador ? administrador.nombre.split(' ')[0]! : 'el administrador de obra'

  for (const [clave, { paso }] of estado.seguir) {
    if (estado.seguidos.has(clave)) continue
    const caso = casos.get(clave)
    if (!caso) continue
    const propuesta = PropuestaDelCaso.safeParse(caso.propuesta).data
    const queFalta = propuesta ? ` Lo que falta: ${propuesta.resumen.replace(/\.$/, '')}.` : ''
    const recordado = caso.pasos.find((p) => p.clave === `recordar:${caso.id}`)?.creadoEn
    const nueva = sumarDias(estado.hoy, 1)
    const entrada =
      paso === 'recordar'
        ? {
            clave,
            asunto: `Recordatorio: ${caso.titulo}`,
            texto: `Le escribo de nuevo por «${caso.titulo}».${queFalta} Necesito su respuesta antes del ${fechaLarga(nueva)}; si no, se lo paso al administrador de obra.`,
            nuevaFechaLimite: nueva,
            loQueHice: `No hubo respuesta, así que le recordé a ${contratista}. Si no responde antes del ${fechaLarga(nueva)}, se lo paso a ${aQuien}.`,
          }
        : {
            clave,
            asunto: `Sin respuesta: ${caso.titulo}`,
            texto: `${contratista} no ha resuelto «${caso.titulo}»${recordado ? `: se lo recordé el ${fechaLarga(fechaEnChile(recordado))} y no respondió` : ''}.${queFalta} Le paso el caso para que decida cómo seguir.`,
            nuevaFechaLimite: null,
            loQueHice: `Le recordé a ${contratista}${recordado ? ` el ${fechaLarga(fechaEnChile(recordado))}` : ''} y no respondió, así que se lo pasé a ${aQuien}.`,
          }
    try {
      await anotar(contexto, 'dar_seguimiento', entrada, await darSeguimiento.ejecutar(entrada, contexto))
    } catch (error) {
      if (!(error instanceof ErrorDeHerramienta)) throw error
      console.error(`No se pudo dar el seguimiento de ${clave} sin el modelo: ${error.message}`)
    }
  }
}
