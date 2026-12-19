import { db } from '../lib/db'
import { fechaLarga, sumarDias } from '../lib/reglas'
import type { Evento } from '../lib/tipos'

// Un acuerdo que la constructora le contó al agente no necesita al modelo para seguir: si el
// contratista no lo confirma a tiempo se le recuerda y después se escala, y cuando lo confirma se
// avisa a su gente. Todo con claves, para que nada se mande dos veces.

const paso = (casoId: string, clave: string, texto: string, eventoId: string | null) =>
  db.pasoCaso.upsert({
    where: { clave: `${clave}:${casoId}` },
    update: {},
    create: { casoId, clave: `${clave}:${casoId}`, texto, eventoId },
  })

/**
 * El contratista confirmó el acuerdo: cada trabajador habilitado de su contrato marco recibe el
 * texto que el agente dejó escrito para él. Lo puede llamar la web al aprobar y lo repite el parte.
 */
export async function avisarAcuerdoConfirmado(casoId: string, eventoId: string | null = null) {
  const caso = await db.caso.findUnique({ where: { id: casoId } })
  if (
    !caso ||
    caso.tipo !== 'acuerdo' ||
    caso.estado !== 'cerrado' ||
    !caso.cierre?.startsWith('Aprobado') ||
    !caso.textoTrabajador ||
    !caso.contratoMarcoId
  ) {
    return 0
  }
  const asignaciones = await db.asignacion.findMany({
    where: { contratoMarcoId: caso.contratoMarcoId, ingreso: 'aprobado' },
    select: { id: true, trabajadorId: true },
  })
  for (const a of asignaciones) {
    const clave = `acuerdo:${caso.id}:${a.trabajadorId}`
    await db.aviso.upsert({
      where: { clave },
      update: {},
      create: {
        clave,
        tipo: 'aviso',
        obraId: caso.obraId,
        contratoMarcoId: caso.contratoMarcoId,
        asignacionId: a.id,
        paraTrabajadorId: a.trabajadorId,
        eventoId,
        asunto: caso.titulo,
        texto: caso.textoTrabajador,
      },
    })
  }
  const gente = asignaciones.length === 1 ? 'al trabajador' : `a los ${asignaciones.length} trabajadores`
  await paso(caso.id, 'avisados', `Se confirmó el acuerdo: se lo avisé ${gente} del contrato.`, eventoId)
  return asignaciones.length
}

/** En el parte: los acuerdos sin confirmar con el plazo vencido, y los confirmados sin avisar. */
export async function seguirAcuerdos(evento: Extract<Evento, { tipo: 'parte_de_la_manana' }>) {
  const hoy = evento.fecha
  const casos = await db.caso.findMany({
    where: { obraId: evento.obraId, tipo: 'acuerdo', contratoMarcoId: { not: null } },
    include: { pasos: { select: { clave: true } }, contratoMarco: { include: { contratista: true, obra: true } } },
  })
  for (const caso of casos) {
    if (caso.estado === 'cerrado') {
      if (!caso.pasos.some((p) => p.clave === `avisados:${caso.id}`)) await avisarAcuerdoConfirmado(caso.id, evento.id)
      continue
    }
    if (caso.estado !== 'esperando_aprobacion' || !caso.plazo || !caso.contratoMarco) continue
    if (caso.plazo.toISOString().slice(0, 10) >= hoy) continue
    const { contratista, obra } = caso.contratoMarco
    const recordado = caso.pasos.some((p) => p.clave === `recordar:${caso.id}`)
    const comun = { obraId: caso.obraId, contratoMarcoId: caso.contratoMarcoId, eventoId: evento.id }

    if (!recordado) {
      const nuevoPlazo = sumarDias(hoy, 1)
      await db.aviso.upsert({
        where: { clave: `recordar:${caso.id}` },
        update: {},
        create: {
          ...comun,
          clave: `recordar:${caso.id}`,
          tipo: 'recordatorio',
          paraEmpresaId: contratista.id,
          asunto: `Falta confirmar: ${caso.titulo}`,
          texto: `${obra.nombre} sigue esperando que confirme el acuerdo «${caso.titulo}». Mientras no lo confirme, no puedo avisarle a su gente. Si no lo confirma el ${fechaLarga(nuevoPlazo)}, se lo paso al administrador de obra.`,
        },
      })
      await db.caso.update({
        where: { id: caso.id },
        data: {
          plazo: new Date(`${nuevoPlazo}T00:00:00Z`),
          siguientePaso: `Aviso al administrador de obra de que ${contratista.razonSocial} no ha confirmado.`,
        },
      })
      await paso(caso.id, 'recordar', `${contratista.razonSocial} no confirmó a tiempo: se lo recordé y le di hasta el ${fechaLarga(nuevoPlazo)}.`, evento.id)
      continue
    }
    if (caso.pasos.some((p) => p.clave === `escalar:${caso.id}`)) continue
    await db.aviso.upsert({
      where: { clave: `escalar:${caso.id}` },
      update: {},
      create: {
        ...comun,
        clave: `escalar:${caso.id}`,
        tipo: 'escalamiento',
        paraEmpresaId: obra.mandanteId,
        asunto: `Sin confirmar: ${caso.titulo}`,
        texto: `${contratista.razonSocial} no ha confirmado el acuerdo «${caso.titulo}», aunque se lo recordé. Sus trabajadores todavía no saben del cambio. Le sugiero llamarlos hoy.`,
      },
    })
    // Sigue esperando la confirmación: el contratista todavía puede confirmarlo.
    await paso(caso.id, 'escalar', `${contratista.razonSocial} siguió sin confirmar: se lo pasé al administrador de obra.`, evento.id)
  }
}
