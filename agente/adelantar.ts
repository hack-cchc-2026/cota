import { db } from '../lib/db'
import { encolar } from '../lib/eventos'
import { alcance, type Quien } from '../lib/permisos'
import { fechaEnChile } from '../lib/reglas'

// Solo para la demo: hace como si hubiera pasado un día en los casos abiertos de una obra. Corre
// un día hacia atrás cada plazo que el agente espera y deja un parte que solo recuerda y escala,
// con texto de plantilla y sin el modelo. No toca contratos, firmas ni fechas de documentos: lo
// que cambia es cuánto espera el agente, y así se ve el recordatorio y el escalamiento en vivo.

const UN_DIA = 24 * 60 * 60 * 1000

export class NoSePuedeAdelantar extends Error {}

export async function adelantarUnDia(quien: Quien, obraId: string): Promise<{ casos: number }> {
  if (quien.tipo !== 'usuario' || quien.rol !== 'administrador_obra') {
    throw new NoSePuedeAdelantar('Solo el administrador de obra puede adelantar un día.')
  }
  const obra = await db.obra.findFirst({ where: { AND: [{ id: obraId }, alcance(quien).obras] } })
  if (!obra) throw new NoSePuedeAdelantar('La obra no existe.')
  const ahora = new Date()
  return db.$transaction(async (tx) => {
    const casos = await tx.caso.findMany({
      where: { obraId, estado: { not: 'cerrado' }, plazo: { not: null } },
      select: { id: true, plazo: true },
    })
    for (const { id, plazo } of casos) {
      await tx.caso.update({ where: { id }, data: { plazo: new Date(plazo!.getTime() - UN_DIA) } })
    }
    await tx.bitacora.create({
      data: {
        obraId,
        actor: 'persona',
        usuarioId: quien.usuarioId,
        accion: 'adelantar_un_dia',
        entrada: { simulado: true, casos: casos.map((c) => c.id) },
      },
    })
    await encolar(
      tx,
      {
        tipo: 'parte_de_la_manana',
        obraId,
        porCuentaDe: { rol: 'mandante', empresaId: obra.mandanteId },
        fecha: fechaEnChile(ahora),
        soloSeguimiento: true,
      },
      `adelantar:${obraId}:${ahora.getTime()}`,
    )
    return { casos: casos.length }
  })
}
