import { plazosSinRespuesta } from '../agente/plazos'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { encolar } from '../lib/eventos'
import { asignar } from './asistencia'
import { cargarCasos } from './casos'
import { COTIZADOS, DIAS, f30, planilla, registrarNoviembre } from './cierre'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'

// La situación 06 de obra, con los papeles del caso 09, y el plazo de las correcciones con la
// planilla de la situación 02. El reloj se adelanta a mano.

type Nota = (linea: string, bien?: boolean) => void
type Vencido = Awaited<ReturnType<typeof plazosSinRespuesta>>[number]

/** Una hora de diciembre de 2026 en Chile. */
const el = (dia: number, hora: string) =>
  new Date(`2026-12-${String(dia).padStart(2, '0')}T${hora}:00-03:00`)

/** Los avisos salen con la hora de verdad: se dejan con la de la situación. */
const fechar = (obra: Obra, desde: Date, creadoEn: Date) =>
  db.aviso.updateMany({ where: { obraId: obra.id, creadoEn: { gte: desde } }, data: { creadoEn } })

async function darPaso(obra: Obra, { evento, clave }: Vencido, momento: Date) {
  const inicio = new Date()
  const { id } = await encolar(db, evento, clave)
  const fila = await db.evento.update({ where: { id }, data: { creadoEn: momento, estado: 'en_proceso' } })
  const { estado, vueltas, error } = await procesarEvento(eventoDesdeFila(fila))
  if (estado !== 'terminado') throw new Error(error ?? estado)
  await db.evento.update({ where: { id }, data: { estado } })
  await fechar(obra, inicio, momento)
  return { vueltas, avisos: await db.aviso.findMany({ where: { eventoId: id } }) }
}

/** Comprueba quién recibe el mensaje, qué trae y qué no puede decir. */
async function esperarMensaje(
  obra: Obra,
  nota: Nota,
  momento: Date,
  { paso, trae, calla }: { paso: 'recordar' | 'escalar'; trae: RegExp[]; calla: RegExp[] },
) {
  const vencidos = await plazosSinRespuesta(momento, obra.id)
  const pasos = vencidos.map((v) => ('pedido' in v.evento ? v.evento.pedido?.paso : null))
  nota(`toca ${paso} y salió [${pasos}]`, pasos.join() === paso)
  if (!vencidos[0]) return
  const { avisos } = await darPaso(obra, vencidos[0], momento)
  const [aviso] = avisos
  const para = paso === 'recordar' ? obra.contratista.id : obra.mandante.id
  nota('sale un solo mensaje, a quien corresponde', avisos.length === 1 && aviso?.paraEmpresaId === para)
  if (!aviso) return
  nota(`tipo ${aviso.tipo}`, aviso.tipo === (paso === 'recordar' ? 'recordatorio' : 'escalamiento'))
  for (const dato of trae) nota(`dice ${dato}`, dato.test(aviso.texto))
  for (const dato of calla) nota(`no dice ${dato}`, !dato.test(aviso.texto))
  nota(`  ${aviso.texto.replaceAll('\n', '\n      ')}`)
  nota('no se repite', (await plazosSinRespuesta(new Date(momento.getTime() + 60_000), obra.id)).length === 0)
}

/** 7:20: el contratista sube el contrato de otra obra. 7:21: se le pide el anexo. */
async function llegaMario(obra: Obra, yaTrabaja = false) {
  const [caso] = cargarCasos(['09'])
  await subirContratoMarco(obra)
  const { id } = await asignar(obra.marcoId, obra.contratista.id, caso!.trabajador, yaTrabaja)
  const documentos = await Promise.all(
    caso!.documentos.map(async (d) => ({ documentoId: await subir(obra, d, id), asignacionId: id })),
  )
  const inicio = new Date()
  await procesar(obra, 'documentos_recibidos', { documentos }, 'contratista', el(14, '07:20'))
  await db.evento.updateMany({ where: { obraId: obra.id }, data: { estado: 'terminado' } })
  await fechar(obra, inicio, el(14, '07:21'))
  return id
}

const MULTAS = /multa|retenci|retener/i
const ESPERA = /portería|porteria|está esperando|espera en/i

const SITUACIONES: { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }[] = [
  {
    nombre: '06 · falta el anexo para entrar y el contratista no contesta',
    async correr(obra, nota) {
      const id = await llegaMario(obra)
      nota('a las 9:20 todavía no toca', (await plazosSinRespuesta(el(14, '09:20'), obra.id)).length === 0)
      await esperarMensaje(obra, nota, el(14, '09:21'), {
        paso: 'escalar',
        trae: [/Mario Rojas/, /7:21/, /anexo/i, /Pinturas Soto/],
        calla: [MULTAS, ESPERA],
      })
      nota('al día siguiente no insiste', (await plazosSinRespuesta(el(15, '10:00'), obra.id)).length === 0)
      const { ingreso } = await db.asignacion.findUniqueOrThrow({ where: { id } })
      nota('sigue sin poder entrar', ingreso === 'pendiente')
    },
  },
  {
    nombre: '06 · el contratista responde justo antes',
    async correr(obra, nota) {
      const id = await llegaMario(obra)
      const [vencido] = await plazosSinRespuesta(el(14, '09:21'), obra.id)
      const borrador = await db.documento.findFirst({ where: { asignacionId: id, origen: 'redactado' } })
      nota('el anexo quedó redactado', borrador?.texto != null)
      const firmado = await subir(
        obra,
        {
          tipo: 'anexo',
          nombre: 'Anexo de traslado',
          texto:
            'Anexo de contrato de trabajo\n\nEn Santiago, a 14 de diciembre de 2026, entre Pinturas Soto Limitada, RUT 77.153.294-2, en adelante el Empleador, y Mario Rojas Catalán, cédula de identidad 19.457.632-3, en adelante el Trabajador, se acuerda modificar el contrato de trabajo de 3 de agosto de 2026.\n\nPrimero: Lugar de trabajo. Desde el 14 de diciembre de 2026 los servicios se prestarán en la obra Edificio Torre B, en la faena de pintura.\n\nSegundo: En todo lo demás sigue vigente el contrato.\n\nFirma del Empleador: [firmado] Luis Soto Bravo, por Pinturas Soto Limitada\n\nFirma del Trabajador: [firmado] Mario Rojas Catalán',
        },
        id,
      )
      const datos = { documentos: [{ documentoId: firmado, asignacionId: id }] }
      const enCola = await encolar(db, {
        tipo: 'documentos_recibidos',
        obraId: obra.id,
        porCuentaDe: { rol: 'contratista', empresaId: obra.contratista.id },
        contratoMarcoId: obra.marcoId,
        ...datos,
      })
      nota('con papeles en la cola, espera', (await plazosSinRespuesta(el(14, '09:21'), obra.id)).length === 0)
      const { estado, error } = await procesarEvento(eventoDesdeFila(enCola))
      if (estado !== 'terminado') throw new Error(error ?? estado)
      await db.evento.update({ where: { id: enCola.id }, data: { estado } })
      nota('después de revisarlos, no toca nada', (await plazosSinRespuesta(el(14, '12:00'), obra.id)).length === 0)
      // El plazo alcanzó a entrar a la cola antes que la respuesta.
      const tardio = vencido && (await darPaso(obra, vencido, el(14, '09:21')))
      nota('el plazo que ya estaba en la cola no escribe', tardio?.vueltas === 0 && tardio.avisos.length === 0)
    },
  },
  {
    nombre: 'ya trabaja en la obra y su contrato no está en regla',
    async correr(obra, nota) {
      await llegaMario(obra, true)
      const avisos = await db.aviso.findMany({ where: { obraId: obra.id, paraEmpresaId: obra.mandante.id } })
      nota('se le avisa al administrador sin esperar', avisos.some((a) => /Mario Rojas/.test(a.texto)))
      nota('no se le vuelve a avisar por plazo', (await plazosSinRespuesta(el(14, '12:00'), obra.id)).length === 0)
      for (const { texto } of avisos) nota(`  ${texto.replaceAll('\n', '\n      ')}`)
    },
  },
  {
    nombre: '02 · la planilla corregida no llega',
    async correr(obra, nota) {
      await registrarNoviembre(obra)
      const papel = { tipo: 'planilla_cotizaciones' as const }
      const documentos = [
        await subir(obra, { ...papel, nombre: 'F30-1', texto: f30() }),
        await subir(obra, { ...papel, nombre: 'Planilla', texto: planilla(COTIZADOS) }),
      ]
      const inicio = new Date()
      const datos = { periodo: '2026-11', documentos }
      await procesar(obra, 'cierre_de_mes_recibido', datos, 'contratista', el(4, '12:00'))
      await db.evento.updateMany({ where: { obraId: obra.id }, data: { estado: 'terminado' } })
      await fechar(obra, inicio, el(4, '12:01'))
      nota('a las 23 horas todavía no toca', (await plazosSinRespuesta(el(5, '11:00'), obra.id)).length === 0)
      const trae = [/Carlos Fuentes/, /Hernán Poblete/]
      const calla = [MULTAS, /\$/, /Jorge Muñoz/]
      await esperarMensaje(obra, nota, el(5, '12:01'), { paso: 'recordar', trae, calla })
      await esperarMensaje(obra, nota, el(6, '12:01'), { paso: 'escalar', trae, calla })
    },
  },
  {
    nombre: 'el F30-1 declara una deuda y el contratista no contesta',
    async correr(obra, nota) {
      await registrarNoviembre(obra)
      const papel = { tipo: 'planilla_cotizaciones' as const }
      const documentos = [
        await subir(obra, { ...papel, nombre: 'F30-1', texto: f30('noviembre de 2026', 1_250_000) }),
        await subir(obra, { ...papel, nombre: 'Planilla', texto: planilla(DIAS) }),
      ]
      const inicio = new Date()
      const datos = { periodo: '2026-11', documentos }
      await procesar(obra, 'cierre_de_mes_recibido', datos, 'contratista', el(4, '12:00'))
      await db.evento.updateMany({ where: { obraId: obra.id }, data: { estado: 'terminado' } })
      await fechar(obra, inicio, el(4, '12:01'))
      await esperarMensaje(obra, nota, el(5, '12:01'), {
        paso: 'recordar',
        trae: [/F30-1/, /deuda/i],
        calla: [MULTAS, /\$|1\.?250/],
      })
      // Lo que sigue lo hace el cierre del día 10.
      nota('no se escala antes del día 10', (await plazosSinRespuesta(el(7, '12:00'), obra.id)).length === 0)
    },
  },
]

export async function correrPlazos(almacen: string): Promise<boolean> {
  const resultados = await Promise.all(
    SITUACIONES.map(async ({ nombre, correr }) => {
      const obra = await montarObra(almacen)
      const lineas: string[] = []
      let acierta = true
      const nota: Nota = (linea, bien) => {
        if (bien === false) acierta = false
        lineas.push(bien === undefined ? `  ${linea}` : `  ${bien ? 'bien' : 'MAL '} ${linea}`)
      }
      try {
        await correr(obra, nota)
      } catch (error) {
        nota(`error: ${(error as Error).message}`, false)
      } finally {
        await borrarObra(obra)
      }
      console.log(`\n${acierta ? 'ACIERTA' : 'FALLA  '}  ${nombre}\n${lineas.join('\n')}`)
      return acierta
    }),
  )
  const aciertos = resultados.filter(Boolean).length
  console.log(`\nPlazos: ${aciertos} de ${resultados.length} situaciones.`)
  return aciertos === resultados.length
}
