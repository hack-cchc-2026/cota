import { readFileSync } from 'node:fs'
import path from 'node:path'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { plazosVencidos } from '../agente/reloj'
import { enviarBorradorAFirma, tieneEspacios } from '../lib/borradores'
import { db } from '../lib/db'
import { encolar } from '../lib/eventos'
import { alcance } from '../lib/permisos'
import { borrarObra, montarObra, type Obra } from './obra'

// El ingreso de un trabajador nuevo, desde su enlace hasta que falta aprobar su ingreso: el contrato
// se redacta solo y cada espera se avisa a su hora, a quien corresponde y una sola vez. Sin el modelo.

const NUESTROS = ['contrato_por_redactar', 'ingreso_detenido', 'ingreso_por_aprobar']
const en = (fecha: string, hora: string) => new Date(`2026-12-${fecha}T${hora}:00-03:00`)

async function dar(obra: Obra, momento: Date) {
  const vencidos = (await plazosVencidos(momento, obra.id)).filter((v) => 'plazo' in v.evento && NUESTROS.includes(v.evento.plazo))
  const ids: string[] = []
  for (const { evento, clave } of vencidos) {
    const { id } = await encolar(db, evento, clave)
    const fila = await db.evento.update({ where: { id }, data: { creadoEn: momento, estado: 'en_proceso' } })
    const { estado, vueltas, error } = await procesarEvento(eventoDesdeFila(fila))
    if (estado !== 'terminado' || vueltas > 0) throw new Error(error ?? `${estado}, ${vueltas} vueltas`)
    await db.evento.update({ where: { id }, data: { estado } })
    ids.push(id)
  }
  return db.aviso.findMany({ where: { eventoId: { in: ids } } })
}

async function recorrer(obra: Obra, nota: (linea: string, bien?: boolean) => void) {
  await db.contratoMarco.update({
    where: { id: obra.marcoId },
    data: { faena: 'pintura interior y exterior', fechaTermino: new Date('2027-04-30T00:00:00Z') },
  })
  await db.documento.create({
    data: {
      obraId: obra.id,
      contratoMarcoId: obra.marcoId,
      tipo: 'contrato_marco',
      nombre: 'Contrato marco',
      leidoEn: new Date(),
      lectura: JSON.parse(readFileSync(path.join(process.cwd(), 'examen', 'fichas', 'contrato-marco.json'), 'utf8')),
    },
  })
  const persona = await db.trabajador.create({
    data: { contratistaId: obra.contratista.id, nombre: 'Carlos Fuentes Muñoz', enlace: `examen-${obra.id}` },
  })
  const asignacion = await db.asignacion.create({
    data: { trabajadorId: persona.id, contratoMarcoId: obra.marcoId, solicitud: { create: { creadaEn: en('14', '09:00') } } },
  })
  const deLaConstructora = alcance({ tipo: 'parte', rol: 'mandante', empresaId: obra.mandante.id, obraId: obra.id }).avisos
  const solicitud = { asignacionId: asignacion.id }
  const mostrar = (avisos: { asunto: string; texto: string }[]) => avisos.forEach((a) => nota(`  ${a.asunto}: ${a.texto.replaceAll('\n', '\n      ')}`))
  const soloAlContratista = async (avisos: { id: string; paraEmpresaId: string | null }[]) =>
    avisos.length === 1 &&
    avisos[0]!.paraEmpresaId === obra.contratista.id &&
    (await db.aviso.count({ where: { AND: [deLaConstructora, { id: avisos[0]!.id }] } })) === 0

  nota('recién invitado no se avisa', (await dar(obra, en('14', '18:00'))).length === 0)
  const invitado = await dar(obra, en('15', '09:00'))
  nota('al día de invitado, solo al contratista y sin que lo vea la constructora', await soloAlContratista(invitado))
  nota('no se repite', (await dar(obra, en('15', '15:00'))).length === 0)
  mostrar(invitado)

  await db.trabajador.update({ where: { id: persona.id }, data: { rut: '12345678-5' } })
  await db.solicitud.update({ where: solicitud, data: { estado: 'enviada', enviadaEn: en('15', '21:30') } })
  nota('de noche no se avisa', (await dar(obra, en('16', '21:40'))).length === 0)
  const enviada = await dar(obra, en('17', '08:00'))
  nota('la solicitud sin responder, solo al contratista', await soloAlContratista(enviada))
  mostrar(enviada)

  await db.solicitud.update({ where: solicitud, data: { estado: 'aceptada' } })
  const redactado = await dar(obra, en('17', '08:01'))
  const contrato = await db.documento.findFirstOrThrow({ where: { asignacionId: asignacion.id } })
  nota('al aceptarlo se redacta el contrato', contrato.origen === 'redactado' && contrato.tipo === 'contrato_trabajo')
  nota('con blancos no se puede enviar a firma', tieneEspacios(contrato.texto ?? ''))
  nota('el contrato lleva su nombre, su RUT y la obra', ['Carlos Fuentes Muñoz', '12345678-5', 'Edificio Torre B, ubicada en Avenida Los Canelos 1450', 'lunes a jueves de 8:00'].every((t) => contrato.texto?.includes(t)))
  const hallazgo = await db.hallazgo.findFirst({ where: { asignacionId: asignacion.id, estado: 'abierto' } })
  nota('aparece en su carpeta para completarlo', hallazgo?.arregloDocumentoId === contrato.id)
  nota('se redacta una sola vez', (await dar(obra, en('17', '08:02'))).length === 0 && (await db.documento.count({ where: { asignacionId: asignacion.id } })) === 1)
  mostrar(redactado)
  nota(`\n${contrato.texto}\n`)

  await db.documento.update({ where: { id: contrato.id }, data: { creadoEn: en('17', '08:01') } })
  const sinEnviar = await dar(obra, en('18', '08:05'))
  nota('el contrato sin enviar, al contratista', await soloAlContratista(sinEnviar))
  mostrar(sinEnviar)

  const texto = contrato.texto!.replace(/_{3,}/g, 'completado')
  const usuario = await db.usuario.create({ data: { empresaId: obra.contratista.id, rol: 'contratista', nombre: 'Luis Soto', email: `examen-${obra.id}@ejemplo.cl` } })
  try {
    await db.$transaction((tx) =>
      enviarBorradorAFirma(tx, {
        documento: { id: contrato.id, nombre: contrato.nombre, texto },
        asignacion: { ...asignacion, contratoMarco: { obraId: obra.id } },
        usuarioId: usuario.id,
      }),
    )
    nota('al trabajador le llega para firmar', (await db.aviso.count({ where: { paraTrabajadorId: persona.id, asunto: 'Tienes un documento para firmar' } })) === 1)
    await db.documento.update({ where: { id: contrato.id }, data: { enviadoAFirmaEn: en('18', '10:00') } })
    const sinFirmar = await dar(obra, en('19', '10:00'))
    nota('sin firma al otro día, se le ofrece el papel', (await soloAlContratista(sinFirmar)) && /en papel/.test(sinFirmar[0]!.texto))
    mostrar(sinFirmar)
  } finally {
    await db.firmaElectronica.deleteMany({ where: { documentoId: contrato.id } })
    await db.bitacora.deleteMany({ where: { usuarioId: usuario.id } })
    await db.usuario.delete({ where: { id: usuario.id } })
  }

  await db.documento.update({ where: { id: contrato.id }, data: { origen: 'subido' } })
  await db.asignacion.update({ where: { id: asignacion.id }, data: { veredicto: 'apto', veredictoEn: en('21', '10:00') } })
  const listo = await dar(obra, en('21', '10:01'))
  nota('con todo en regla, a la constructora', listo.length === 1 && listo[0]!.paraEmpresaId === obra.mandante.id)
  nota('antes de 2 horas no insiste', (await dar(obra, en('21', '11:59'))).length === 0)
  const otraVez = await dar(obra, en('21', '12:01'))
  nota('a las 2 horas lo recuerda', otraVez.length === 1 && otraVez[0]!.tipo === 'recordatorio')
  nota('y no insiste más', (await dar(obra, en('21', '18:00'))).length === 0)
  mostrar([...listo, ...otraVez])
}

export async function correrIngreso(almacen: string): Promise<boolean> {
  const obra = await montarObra(almacen)
  const lineas: string[] = []
  let acierta = true
  try {
    await recorrer(obra, (linea, bien) => {
      if (bien === false) acierta = false
      lineas.push(bien === undefined ? `  ${linea}` : `  ${bien ? 'bien' : 'MAL '} ${linea}`)
    })
  } catch (error) {
    acierta = false
    lineas.push(`  MAL  error: ${(error as Error).message}`)
  } finally {
    await db.solicitud.deleteMany({ where: { asignacion: { contratoMarcoId: obra.marcoId } } })
    await borrarObra(obra)
  }
  console.log(`\n${acierta ? 'ACIERTA' : 'FALLA  '}  el ingreso de un trabajador nuevo\n${lineas.join('\n')}`)
  return acierta
}
