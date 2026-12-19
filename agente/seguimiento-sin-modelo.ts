import { db } from '../lib/db'
import { fechaEnChile, fechaLarga, sumarDias } from '../lib/reglas'
import { PropuestaDelCaso } from '../lib/tipos'
import { anotar } from './bucle'
import { ErrorDeHerramienta, type Contexto } from './contexto'
import { quienResponde } from './casos'
import { darSeguimiento } from './herramientas/casos'
import { situacionesDe } from './situaciones'

type Caso = { id: string; clave: string; tipo: string; titulo: string; estado: string; siguientePaso: string | null; propuesta: unknown; asignacion: { ingreso: string; veredicto: string | null } | null; pasos: { clave: string | null; creadoEn: Date }[] }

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
    // Al escalar se nombra a quien se le recordó, que el recordatorio dejó anotado.
    const recordatorio = await db.aviso.findFirst({
      where: { tipo: 'recordatorio', clave: { startsWith: `caso:${caso.id}:` } },
      select: { paraEmpresaId: true },
    })
    const alMandante = recordatorio ? recordatorio.paraEmpresaId === marco.obra.mandanteId : quienResponde(caso) === 'mandante'
    const responde = alMandante ? marco.obra.mandante.razonSocial : contratista
    const recordado = caso.pasos.find((p) => p.clave === `recordar:${caso.id}`)?.creadoEn
    const nueva = sumarDias(estado.hoy, 1)
    const entrada =
      paso === 'recordar'
        ? {
            clave,
            asunto: `Recordatorio: ${caso.titulo}`,
            texto: `Le escribo de nuevo por «${caso.titulo}».${queFalta} Necesito su respuesta antes del ${fechaLarga(nueva)}; si no, se lo paso al administrador de obra.`,
            nuevaFechaLimite: nueva,
            loQueHice: `Le recordé a ${responde}, porque no hubo respuesta. Si no responde antes del ${fechaLarga(nueva)}, se lo paso a ${aQuien}.`,
          }
        : {
            clave,
            asunto: `Sin respuesta: ${caso.titulo}`,
            texto: `${responde} no ha resuelto «${caso.titulo}»${recordado ? `: se lo recordé el ${fechaLarga(fechaEnChile(recordado))} y no respondió` : ''}.${queFalta} Le paso el caso para que decida cómo seguir.`,
            nuevaFechaLimite: null,
            loQueHice: `Escalé el caso a ${aQuien}: le recordé a ${responde}${recordado ? ` el ${fechaLarga(fechaEnChile(recordado))}` : ''} y no respondió.`,
          }
    try {
      await anotar(contexto, 'dar_seguimiento', entrada, await darSeguimiento.ejecutar(entrada, contexto))
    } catch (error) {
      if (!(error instanceof ErrorDeHerramienta)) throw error
      console.error(`No se pudo dar el seguimiento de ${clave} sin el modelo: ${error.message}`)
    }
  }
}
