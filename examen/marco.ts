import { plazosVencidos } from '../agente/reloj'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import { encolar } from '../lib/eventos'
import { contieneFrase } from '../lib/reglas'
import { asignar } from './asistencia'
import { cargarCasos, cargarContratoMarco, cargarPropuestos, type Caso } from './casos'
import { registrarNoviembre } from './cierre'
import { borrarObra, montarObra, procesar, subir, subirContratoMarco, type Obra } from './obra'

// El contrato marco y sus anexos, y lo que el reloj despierta solo. Las fechas se adelantan a mano.

type Nota = (linea: string, bien?: boolean) => void
type Situacion = { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }

const en = (fecha: string, hora: string) => new Date(`${fecha}T${hora}:00-03:00`)

/** Sube un documento como contrato marco y devuelve los mensajes que salieron. */
async function llegaMarco(obra: Obra, nombre: string, texto: string) {
  const documentoId = await subir(obra, { tipo: 'contrato_marco', nombre, texto })
  const desde = new Date()
  const { vueltas } = await procesar(obra, 'contrato_marco_recibido', { documentoId }, 'mandante')
  const avisos = await db.aviso.findMany({ where: { obraId: obra.id, creadoEn: { gte: desde } } })
  const para = (empresa: { id: string }) =>
    avisos
      .filter((a) => a.paraEmpresaId === empresa.id)
      .map((a) => `${a.asunto}\n${a.texto}`)
      .join('\n\n')
  return { vueltas, alMandante: para(obra.mandante), alContratista: para(obra.contratista) }
}

const mostrar = (nota: Nota, quien: string, texto: string) =>
  nota(`  ${quien}: ${texto.replaceAll('\n', '\n      ') || 'nada'}`)

async function llegaGente(obra: Obra, casos: Caso[]) {
  const gente = new Map<string, string>()
  const documentos: { documentoId: string; asignacionId: string }[] = []
  for (const caso of casos) {
    const { id } = await asignar(obra.marcoId, obra.contratista.id, caso.trabajador, false)
    gente.set(caso.id.slice(0, 2), id)
    for (const d of caso.documentos) {
      documentos.push({ documentoId: await subir(obra, d, id), asignacionId: id })
    }
  }
  await procesar(obra, 'documentos_recibidos', { documentos })
  return gente
}

const anexo = (firmaContratista: string) => `Anexo N.º 1 al contrato de subcontratación de obra

En Santiago, a 10 de noviembre de 2026, entre Constructora Andes SpA, RUT 76.412.835-4, el Mandante, y Pinturas Soto Limitada, RUT 77.153.294-2, el Contratista, se acuerda modificar el contrato de la obra Edificio Torre B firmado el 26 de octubre de 2026.

Primero: Inicio. Por el atraso en la entrega de terreno, la faena comienza el 16 de noviembre de 2026.

Segundo: En todo lo demás sigue vigente el contrato.

Firma del Mandante: [firmado] Rodrigo Ibáñez Morales, por Constructora Andes SpA

Firma del Contratista: ${firmaContratista}`

// El parte de la mañana se prueba en examen/parte.ts: aquí solo cuentan los plazos.
const sinParte = async (momento: Date, obraId: string) =>
  (await plazosVencidos(momento, obraId)).filter((v) => v.evento.tipo !== 'parte_de_la_manana')

/** Pone en la cola lo que toca a esa hora y lo atiende. */
async function pasaLaHora(obra: Obra, momento: Date) {
  const vencidos = await sinParte(momento, obra.id)
  const avisos = []
  for (const { evento, clave } of vencidos) {
    const { id } = await encolar(db, evento, clave)
    const fila = await db.evento.update({ where: { id }, data: { creadoEn: momento, estado: 'en_proceso' } })
    const { estado, error } = await procesarEvento(eventoDesdeFila(fila))
    if (estado !== 'terminado') throw new Error(error ?? estado)
    await db.evento.update({ where: { id }, data: { estado } })
    avisos.push(...(await db.aviso.findMany({ where: { eventoId: id } })))
  }
  const plazos = vencidos.map(({ evento }) => ('plazo' in evento ? evento.plazo : evento.tipo)).sort()
  return { plazos: plazos.join(), avisos }
}

const SITUACIONES: Situacion[] = [
  {
    nombre: 'llega el contrato marco completo',
    async correr(obra, nota) {
      const { alMandante, alContratista } = await llegaMarco(obra, 'Contrato marco', cargarContratoMarco())
      nota('al administrador le pide confirmar, sin problemas', /confírme/.test(alMandante) && !/resolver/.test(alMandante))
      nota('al contratista le cuenta las reglas', /30 de abril de 2027/.test(alContratista) && /pintura/i.test(alContratista))
      mostrar(nota, 'administrador', alMandante)
      mostrar(nota, 'contratista', alContratista)
    },
  },
  {
    nombre: 'al contrato le falta una firma y el horario, y después llega un archivo equivocado',
    async correr(obra, nota) {
      const entero = cargarContratoMarco()
      const [antes, resto] = entero.split(/(?=## Octavo)/)
      const sinHorario = `${antes}${resto!.slice(resto!.indexOf('## Noveno'))}`
      const roto = sinHorario.replace(/(Firmado:) Luis Soto Bravo.*/, 'Firma del Contratista: [sin firma]')
      if (roto === sinHorario || sinHorario === entero) throw new Error('El contrato cambió de formato.')
      const { alMandante, alContratista } = await llegaMarco(obra, 'Contrato marco', roto)
      nota('dice que falta la firma', /firma del contratista/i.test(alMandante))
      nota('dice que falta el horario', /horario/i.test(alMandante))
      nota('al contratista todavía no le escribe', alContratista === '')
      mostrar(nota, 'administrador', alMandante)

      const otro = await llegaMarco(obra, 'Contrato marco', cargarCasos(['01'])[0]!.documentos[0]!.texto)
      nota('avisa que no es el contrato', /no parece el contrato/.test(otro.alMandante))
      const { faena, fechaTermino } = await db.contratoMarco.findUniqueOrThrow({ where: { id: obra.marcoId } })
      nota('las reglas no cambian', /pintura/i.test(faena ?? '') && fechaTermino !== null)
    },
  },
  {
    nombre: 'un anexo corre el inicio de la faena',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const gente = await llegaGente(obra, cargarCasos(['01', '04']))
      const estado = async (caso: string) =>
        db.asignacion.findUniqueOrThrow({
          where: { id: gente.get(caso)! },
          include: { trabajador: true, hallazgos: { where: { estado: 'abierto' } } },
        })
      const [uno, cuatro] = [await estado('01'), await estado('04')]
      nota('antes los dos son aptos', uno.veredicto === 'apto' && cuatro.veredicto === 'apto')

      const sinFirma = await llegaMarco(obra, 'Anexo 1', anexo('[sin firma]'))
      nota('sin las dos firmas no rige', /no tiene la firma/.test(sinFirma.alMandante) && sinFirma.vueltas === 0)

      const { alMandante, alContratista } = await llegaMarco(obra, 'Anexo 1', anexo('[firmado] Luis Soto Bravo, por Pinturas Soto Limitada'))
      const [unoAhora, cuatroAhora] = [await estado('01'), await estado('04')]
      nota(`quien empezó antes queda observado: ${unoAhora.veredictoRazon}`, unoAhora.veredicto === 'observado')
      const marco = await db.contratoMarco.findUniqueOrThrow({
        where: { id: obra.marcoId },
        include: { documentos: { where: { nombre: 'Anexo 1' }, orderBy: { creadoEn: 'desc' } } },
      })
      nota('la cita es del anexo', JSON.stringify(unoAhora.hallazgos).includes(marco.documentos[0]!.id))
      nota('al otro no se le revisa de nuevo', cuatroAhora.veredictoEn?.getTime() === cuatro.veredictoEn?.getTime())
      nota('el resto del contrato sigue', marco.fechaTermino?.toISOString().startsWith('2027-04-30') === true)
      nota('el contrato se confirma otra vez', marco.reglasConfirmadasPorMandanteEn === null)
      nota('dice qué cambió', /16 de noviembre de 2026/.test(alMandante))
      // En un mensaje basta el nombre con el primer apellido.
      const nombra = ({ trabajador }: typeof uno) =>
        contieneFrase(alContratista, trabajador.nombre.split(' ').slice(0, 2).join(' '))
      nota('al contratista le nombra solo a quien cambia', nombra(unoAhora) && !nombra(cuatro))
      mostrar(nota, 'administrador', alMandante)
      mostrar(nota, 'contratista', alContratista)
    },
  },
  {
    nombre: 'no llegan la asistencia ni la ficha del día',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      await asignar(obra.marcoId, obra.contratista.id, cargarCasos(['01'])[0]!.trabajador, true)
      const lunes = '2026-12-14'
      const toca = async (dia: string, hora: string) => (await sinParte(en(dia, hora), obra.id)).length
      nota('a las 8:59 no toca', (await toca(lunes, '08:59')) === 0)
      const ocho = await plazosVencidos(en(lunes, '08:00'), obra.id)
      nota('a las 8:00 toca el parte de la mañana', ocho.map((v) => v.evento.tipo).join() === 'parte_de_la_manana')
      nota('el sábado no toca', (await toca('2026-12-12', '10:30')) === 0)
      nota('en Navidad no toca', (await toca('2026-12-25', '10:30')) === 0)
      nota('terminada la faena no toca', (await toca('2027-05-03', '10:30')) === 0)
      const nueve = await pasaLaHora(obra, en(lunes, '09:00'))
      nota(`a las 9:00: ${nueve.plazos}`, nueve.plazos === 'sin_asistencia,sin_ficha')
      nota('son recordatorios', nueve.avisos.length === 2 && nueve.avisos.every((a) => a.tipo === 'recordatorio'))
      nota('no se repite', (await toca(lunes, '09:30')) === 0)
      await db.evento.create({
        data: {
          tipo: 'asistencia_recibida',
          obraId: obra.id,
          porCuentaDeRol: 'mandante',
          porCuentaDeEmpresaId: obra.mandante.id,
          datos: { fecha: lunes },
        },
      })
      const diez = await pasaLaHora(obra, en(lunes, '10:00'))
      nota(`llegó la asistencia; a las 10:00: ${diez.plazos}`, diez.plazos === 'sin_ficha')
      nota('se le avisa al administrador', diez.avisos.length === 1 && diez.avisos[0]!.paraEmpresaId === obra.mandante.id && diez.avisos[0]!.tipo === 'escalamiento')
      for (const a of [...nueve.avisos, ...diez.avisos]) mostrar(nota, a.tipo, a.texto)
    },
  },
  {
    nombre: 'le vence el examen de altura a alguien que ya trabaja',
    async correr(obra, nota) {
      const crudo = cargarPropuestos().conElPapel.find((c) => c.id.startsWith('13'))!
      const caso = {
        ...crudo,
        documentos: crudo.documentos.map((d) => ({
          ...d,
          texto: d.texto.replace('30 de junio de 2027', '10 de enero de 2027'),
        })),
      }
      await subirContratoMarco(obra)
      const id = (await llegaGente(obra, [caso])).get('13')!
      const { veredicto } = await db.asignacion.update({ where: { id }, data: { ingreso: 'aprobado' } })
      nota('entra apto', veredicto === 'apto')
      nota('31 días antes no toca', !(await plazosVencidos(en('2026-12-10', '08:00'), obra.id)).some((v) => v.clave.startsWith('papel')))
      const treinta = await pasaLaHora(obra, en('2026-12-11', '08:00'))
      nota(`30 días antes: ${treinta.plazos}`, treinta.plazos.includes('papel_por_vencer'))
      const suyos = treinta.avisos.filter((a) => a.asignacionId === id)
      nota('un recordatorio al contratista, con la fecha', suyos.length === 1 && suyos[0]!.paraEmpresaId === obra.contratista.id && /10 de enero de 2027/.test(suyos[0]!.texto))
      nota('no se repite', (await sinParte(en('2026-12-11', '08:30'), obra.id)).length === 0)
      // Diez días antes lo toma el parte de la mañana.
      await procesar(obra, 'parte_de_la_manana', { fecha: '2026-12-31' }, 'mandante')
      nota('el parte abre el caso', (await db.caso.count({ where: { asignacionId: id, tipo: 'papel_por_vencer' } })) === 1)
      const siete = await pasaLaHora(obra, en('2027-01-03', '08:00'))
      nota('7 días antes el reloj no escribe lo mismo otra vez', siete.plazos.includes('papel_por_vencer') && siete.avisos.every((a) => a.asignacionId !== id))
      const { avisos } = await pasaLaHora(obra, en('2027-01-11', '08:00'))
      const ahora = await db.asignacion.findUniqueOrThrow({ where: { id } })
      nota(`al vencer: ${ahora.veredicto}. ${ahora.veredictoRazon}`, ahora.veredicto === 'no_apto')
      nota('se avisa a los dos', [obra.mandante, obra.contratista].every((e) => avisos.some((a) => a.paraEmpresaId === e.id)))
      nota('no se repite', !(await plazosVencidos(en('2027-01-11', '08:30'), obra.id)).some((v) => v.clave.startsWith('papel')))
      for (const a of avisos) mostrar(nota, a.tipo, a.texto)
    },
  },
  {
    nombre: 'termina el día 10 y se cierra el mes',
    async correr(obra, nota) {
      await registrarNoviembre(obra)
      const cierres = async (dia: string) =>
        (await plazosVencidos(en(dia, '00:05'), obra.id)).filter((v) => v.clave.startsWith('cierre_de_mes'))
      nota('el día 10 todavía no', (await cierres('2026-12-10')).length === 0)
      const [cierre] = await cierres('2026-12-11')
      nota('el 11 se cierra noviembre', cierre?.clave.endsWith('2026-11') === true)
      if (cierre) await encolar(db, cierre.evento, cierre.clave)
      nota('una sola vez', (await cierres('2026-12-12')).length === 0)
    },
  },
]

export async function correrMarcoYReloj(almacen: string): Promise<boolean> {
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
  console.log(`\nContrato marco y reloj: ${aciertos} de ${resultados.length} situaciones.`)
  return aciertos === resultados.length
}
