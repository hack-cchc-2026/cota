import { db } from '../lib/db'
import type { Evento } from '../lib/tipos'

// Los avisos que escribe el código, sin el modelo. La clave impide mandar dos veces el mismo.

export type PlazoVencido = Extract<Evento, { tipo: 'plazo_vencido' }>
type Mensaje = { para: string; contratoMarcoId?: string; asignacionId?: string; asunto: string; texto: string }

export async function enviar(
  evento: PlazoVencido,
  tipo: 'aviso' | 'recordatorio' | 'escalamiento',
  mensaje: Mensaje,
) {
  const { para, ...resto } = mensaje
  const clave = `${evento.id}:${tipo}:${para}`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: { ...resto, clave, tipo, obraId: evento.obraId, eventoId: evento.id, paraEmpresaId: para },
  })
}
