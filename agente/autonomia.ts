import { fechaDelPermiso, permisoVigente } from '../lib/autonomia'
import { CON_PERMISO, claseDe, sePuedeDar } from '../lib/autonomia/reglas'
import { enviarBorradorAFirma, tieneEspacios } from '../lib/borradores'
import { db } from '../lib/db'
import type { PropuestaDelCaso } from '../lib/tipos'
import type { Contexto } from './contexto'

// Cuando una persona le dio permiso al agente para una clase de propuesta en su contrato marco,
// el agente la ejecuta sin esperar y avisa después. Lo decide el código, no el modelo: el modelo
// solo propone, igual que siempre, y aquí se mira si hay un permiso vigente.

export type ActuadoPorPermiso = { hecho: true; texto: string } | { hecho: false; motivo: string }

export async function actuarPorPermiso(
  contexto: Contexto,
  casoId: string,
  propuesta: PropuestaDelCaso,
): Promise<ActuadoPorPermiso | null> {
  const { marco, evento } = contexto
  const caso = await db.caso.findUniqueOrThrow({
    where: { id: casoId },
    include: { asignacion: { include: { contratoMarco: true, trabajador: true } } },
  })
  const clase = claseDe(caso.tipo, propuesta.accion)
  if (!sePuedeDar(clase) || propuesta.decide !== CON_PERMISO[clase].decide) return null
  const permiso = await permisoVigente(marco.id, clase)
  if (!permiso || caso.estado !== 'esperando_aprobacion' || !caso.asignacion) return null

  const documento = propuesta.documentoId
    ? await db.documento.findFirst({
        where: { id: propuesta.documentoId, asignacionId: caso.asignacion.id, origen: 'redactado', enviadoAFirmaEn: null },
      })
    : null
  const pasoClave = `permiso:${caso.id}`
  if (!documento?.texto || tieneEspacios(documento.texto)) {
    const motivo = 'No lo envié solo aunque tengo permiso: el borrador tiene espacios por llenar. Queda para tu aprobación.'
    await db.pasoCaso.upsert({
      where: { clave: pasoClave },
      update: {},
      create: { casoId: caso.id, texto: motivo, clave: pasoClave, eventoId: evento.id },
    })
    return { hecho: false, motivo }
  }

  const desde = fechaDelPermiso(permiso.decididoEn)
  const quien = caso.asignacion.trabajador.nombre
  const texto = `Envié solo a firma «${documento.nombre}» por el permiso del ${desde}. Firma simulada.`
  const asignacion = caso.asignacion
  const ahora = new Date()
  const enviado = await db.$transaction(async (tx) => {
    const { count } = await tx.caso.updateMany({
      where: { id: caso.id, estado: 'esperando_aprobacion' },
      data: { estado: 'cerrado', cerradoEn: ahora, cierre: `Enviado por el agente con el permiso del ${desde}.` },
    })
    if (count === 0) return false
    // La firma del empleador queda a nombre de quien dio el permiso: fue esa persona quien lo autorizó.
    const ok = await enviarBorradorAFirma(tx, {
      documento: { id: documento.id, nombre: documento.nombre, texto: documento.texto! },
      asignacion,
      usuarioId: permiso.decididoPorId,
    })
    if (!ok) throw new Error('El borrador ya había salido a firma.')
    if (caso.propuestaId) {
      await tx.propuesta.updateMany({
        where: { id: caso.propuestaId, estado: 'pendiente' },
        data: {
          estado: 'aprobada',
          decididaPorId: permiso.decididoPorId,
          decididaEn: ahora,
          motivoDecision: `Por el permiso del ${desde}.`,
        },
      })
    }
    await tx.pasoCaso.upsert({
      where: { clave: pasoClave },
      update: {},
      create: { casoId: caso.id, texto: `Lo envié solo por el permiso del ${desde}.`, clave: pasoClave, eventoId: evento.id },
    })
    await tx.bitacora.create({
      data: {
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        eventoId: evento.id,
        actor: 'agente',
        accion: 'actuar_por_permiso',
        entrada: { casoId: caso.id, tipo: caso.tipo, accion: propuesta.accion, permisoId: permiso.id },
        salida: { documentoId: documento.id },
      },
    })
    // Avisa después a quien decide, que es quien dio el permiso.
    const aviso = `permiso:${caso.id}`
    await tx.aviso.upsert({
      where: { clave: aviso },
      update: {},
      create: {
        clave: aviso,
        tipo: 'aviso',
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: asignacion.id,
        eventoId: evento.id,
        paraEmpresaId: CON_PERMISO[clase].decide === 'contratista' ? marco.contratistaId : marco.obra.mandanteId,
        asunto: `Envié solo la ${CON_PERMISO[clase].singular} de ${quien}`,
        texto: `${texto} Si no corresponde, puedes quitarme el permiso en Casos, en «Lo que el agente hace solo en esta obra».`,
      },
    })
    return true
  })
  return enviado ? { hecho: true, texto } : null
}
