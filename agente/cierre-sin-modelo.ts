import { fechaLarga, pesos, sinMontos } from '../lib/reglas'
import { anotar } from './bucle'
import type { Contexto } from './contexto'
import { enviarAviso } from './herramientas/avisar'
import { proponerRetencion } from './herramientas/retener'

type Hallazgo = { descripcion: string; arreglo: { resumen: string } | null }
type Cierre = { mes: string; plazo: string; vencido: boolean; hallazgos: Hallazgo[] }

/**
 * Lo que el modelo no alcanzó a hacer en el cierre de mes lo termina el código, con sus propios
 * textos: la retención y los avisos no pueden quedar colgando porque la API no respondió. Usa las
 * mismas herramientas, así que no repite lo que el modelo ya hizo y queda en la bitácora igual.
 */
export async function terminarCierreSinModelo(contexto: Contexto, { mes, plazo, vencido, hallazgos }: Cierre) {
  const { marco, retencion } = contexto
  const lista = hallazgos.map((h) => `- ${h.descripcion}${h.arreglo ? ` Para corregirlo: ${h.arreglo.resumen}` : ''}`).join('\n')

  if (retencion && !contexto.retencionPropuesta) {
    const entrada = {
      fundamento: `El cierre de ${mes} de ${marco.contratista.razonSocial} en ${marco.obra.nombre} no está en regla:\n${lista}\n\nSe propone retener mientras no se regularice. La decisión es suya.`,
    }
    await anotar(contexto, 'proponer_retencion', entrada, await proponerRetencion.ejecutar(entrada, contexto))
  }

  const textos = {
    contratista: {
      asunto: `Cierre de ${mes}: hay que corregir`,
      texto: `Revisé los papeles de ${mes} de ${marco.obra.nombre}.\n${sinMontos(lista)}\n\n${
        vencido ? `El plazo venció el ${fechaLarga(plazo)}. Envíe lo que falta cuanto antes.` : `Tiene plazo hasta el ${fechaLarga(plazo)}.`
      }`,
    },
    mandante: {
      asunto: `Cierre de ${mes} de ${marco.contratista.razonSocial}`,
      texto: `Revisé el cierre de ${mes} de ${marco.contratista.razonSocial} en ${marco.obra.nombre}.\n${lista}${
        retencion?.monto
          ? `\n\nPropongo retener ${pesos(retencion.monto)} del estado de pago hasta que se regularice. La decisión es suya.`
          : ''
      }`,
    },
  }
  for (const para of contexto.porAvisar) {
    if (contexto.avisados.has(para)) continue
    const entrada = { para, asignacionId: null, ...textos[para] }
    await anotar(contexto, 'enviar_aviso', entrada, await enviarAviso.ejecutar(entrada, contexto))
  }
}
