import { readFileSync } from 'node:fs'
import path from 'node:path'
import { ausenciasParaElTermino } from '../agente/ausencias'
import type { Contexto } from '../agente/contexto'
import { cerrarMes } from '../agente/mes'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { plazosVencidos } from '../agente/reloj'
import { db } from '../lib/db'
import { encolar, type EventoNuevo } from '../lib/eventos'
import { alcance } from '../lib/permisos'
import { maquetaDeAusencia, NOMBRE_DEL_COMPROBANTE, PAPEL_DE_AUSENCIA, type AusenciaGuardada } from '../lib/reglas'
import { calendarioOSupuesto } from '../agente/calendario'
import { borrarObra, montarObra, type Obra } from './obra'

// Unas vacaciones de principio a fin, y una licencia: qué dice el agente en cada momento, a quién, y qué
// no alcanza a ver la constructora. Sin el modelo.

const en = (dia: string, hora: string) => new Date(`${dia.length > 2 ? dia : `2026-12-${dia}`}T${hora}:00-03:00`)
const CONTRATO_HASTA = (valor: string) => ({
  tipo: 'contrato_trabajo',
  titulo: 'Contrato de trabajo',
  datos: [{ campo: 'fecha_termino', valor, pagina: 1, texto: valor }],
  firmas: [],
  ilegibles: [],
})
const CIERRES_QUE_SE_MIRAN = ['2026-12-14', '2027-01-06']

async function dar(obra: Obra, momento: Date, ademas: { evento: EventoNuevo; clave: string }[] = []) {
  const vencidos = (await plazosVencidos(momento, obra.id)).filter((v) => 'plazo' in v.evento && (v.evento.plazo.startsWith('ausencia_') || (v.evento.plazo === 'cierre_del_dia' && CIERRES_QUE_SE_MIRAN.includes(v.evento.fecha)) || (v.evento.plazo === 'papeles_del_mes' && v.evento.fecha >= '2027-03')))
  const ids: string[] = []
  for (const { evento, clave } of [...ademas, ...vencidos]) {
    const { id } = await encolar(db, evento, clave)
    const fila = await db.evento.update({ where: { id }, data: { creadoEn: momento, estado: 'en_proceso' } })
    const { estado, vueltas, error } = await procesarEvento(eventoDesdeFila(fila))
    if (estado !== 'terminado' || vueltas > 0) throw new Error(error ?? `${estado}, ${vueltas} vueltas`)
    await db.evento.update({ where: { id }, data: { estado } })
    ids.push(id)
  }
  return db.aviso.findMany({ where: { eventoId: { in: ids } }, orderBy: { creadoEn: 'asc' } })
}

async function recorrer(obra: Obra, nota: (linea: string, bien?: boolean) => void) {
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
  const crear = async (nombre: string, rut: string) => {
    const persona = await db.trabajador.create({ data: { contratistaId: obra.contratista.id, nombre, rut, enlace: `examen-${obra.id}-${rut}` } })
    return db.asignacion.create({ data: { trabajadorId: persona.id, contratoMarcoId: obra.marcoId, ingreso: 'aprobado', veredicto: 'apto', veredictoEn: en('01', '09:00') } })
  }
  const carlos = await crear('Carlos Fuentes Muñoz', '12345678-5')
  const ana = await crear('Ana Rivas Lagos', '11111111-1')
  const calendario = await calendarioOSupuesto(obra.marcoId)
  const registrar = async (asignacionId: string, nombre: string, datos: Omit<AusenciaGuardada, 'ojo' | 'motivo' | 'detalle' | 'conGoce'>, creadoEn: Date, enviadoAFirmaEn: Date | null) => {
    const guardada: AusenciaGuardada = { motivo: '', detalle: '', conGoce: null, ojo: [], ...datos }
    return db.documento.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        asignacionId,
        tipo: 'otro',
        papel: PAPEL_DE_AUSENCIA,
        origen: 'redactado',
        nombre: NOMBRE_DEL_COMPROBANTE(guardada),
        fecha: new Date(`${datos.desde}T00:00:00Z`),
        clasificacion: guardada,
        texto: maquetaDeAusencia(guardada, { empresa: obra.contratista, trabajador: { nombre, rut: null }, obra: 'Edificio Torre B' }, calendario),
        creadoEn,
        enviadoAFirmaEn,
      },
    })
  }
  const marcar = (asignacionId: string, nombre: string, dia: string, soloFicha = false) =>
    db.registroDia.create({ data: { obraId: obra.id, asignacionId, rut: asignacionId, nombre, fecha: new Date(`${dia.length > 2 ? dia : `2026-12-${dia}`}T00:00:00Z`), enFicha: soloFicha, enAsistencia: !soloFicha } })
  const acordada = (documentoId: string, asignacionId: string, fecha: string) => ({
    clave: `ausencia_acordada:${documentoId}`,
    evento: { tipo: 'plazo_vencido', plazo: 'ausencia_acordada', obraId: obra.id, porCuentaDe: { rol: 'contratista', empresaId: obra.contratista.id }, contratoMarcoId: obra.marcoId, asignacionId, documentoId, fecha } as const,
  })
  const laConstructora = alcance({ tipo: 'parte', rol: 'mandante', empresaId: obra.mandante.id, obraId: obra.id })
  const mostrar = (avisos: { asunto: string; texto: string; paraTrabajadorId: string | null; paraEmpresaId: string | null }[]) =>
    avisos.forEach((a) => nota(`  ${a.paraTrabajadorId ? 'AL TRABAJADOR' : a.paraEmpresaId === obra.mandante.id ? 'A LA CONSTRUCTORA' : 'AL CONTRATISTA'}: ${a.asunto}. ${a.texto.replaceAll('\n', '\n      ')}`))
  const sinLaConstructora = async (avisos: { id: string }[]) => (await db.aviso.count({ where: { AND: [laConstructora.avisos, { id: { in: avisos.map((a) => a.id) } }] } })) === 0

  // Vacaciones del lunes 14 al viernes 18, pedidas el 9.
  const vacaciones = await registrar(carlos.id, 'Carlos Fuentes Muñoz', { clase: 'vacaciones', desde: '2026-12-14', hasta: '2026-12-18', folio: '', dias: 5 }, en('09', '09:00'), null)
  nota('recién redactadas no insiste', (await dar(obra, en('09', '15:00'))).length === 0)
  const sinEnviar = await dar(obra, en('10', '09:00'))
  nota('al día sin enviar, solo al contratista y en privado', sinEnviar.length === 1 && sinEnviar[0]!.paraEmpresaId === obra.contratista.id && (await sinLaConstructora(sinEnviar)))
  mostrar(sinEnviar)
  nota('no se repite', (await dar(obra, en('10', '15:00'))).length === 0)
  const delTrabajador = alcance({ tipo: 'trabajador', trabajadorId: carlos.trabajadorId }).documentos
  const loVe = (quien: typeof delTrabajador) => db.documento.count({ where: { AND: [quien, { id: vacaciones.id }] } })
  nota('el trabajador no lo ve hasta que se lo envían', (await loVe(delTrabajador)) === 0)
  await db.documento.update({ where: { id: vacaciones.id }, data: { enviadoAFirmaEn: en('10', '16:00') } })
  nota('enviado, lo ve el trabajador y no la constructora', (await loVe(delTrabajador)) === 1 && (await loVe(laConstructora.documentos)) === 0)
  nota('de noche no escribe', (await dar(obra, en('11', '21:00'))).length === 0)
  const sinFirmar = await dar(obra, en('13', '10:00'))
  nota('sin firma y mañana empieza: a los dos', sinFirmar.length === 2 && sinFirmar.some((a) => a.paraTrabajadorId === carlos.trabajadorId) && (await sinLaConstructora(sinFirmar)))
  mostrar(sinFirmar)

  await db.firmaElectronica.create({ data: { documentoId: vacaciones.id, firmante: 'trabajador', trabajadorId: carlos.trabajadorId, huella: 'x', simulada: true, firmadaEn: en('13', '12:00') } })
  const acuerdo = await dar(obra, en('13', '12:01'), [acordada(vacaciones.id, carlos.id, '2026-12-13')])
  nota('al firmar, la constructora recibe solo las fechas', acuerdo.length === 1 && acuerdo[0]!.paraEmpresaId === obra.mandante.id && !/vacaciones/i.test(acuerdo[0]!.asunto + acuerdo[0]!.texto))
  mostrar(acuerdo)

  await marcar(ana.id, 'Ana Rivas Lagos', '14')
  const lunes = await dar(obra, en('14', '18:00'))
  nota('el cierre del día lo dice aparte de quienes faltaron', lunes.length === 1 && /Con ausencia justificada: Carlos Fuentes Muñoz \(hasta el viernes 18 de diciembre\)/.test(lunes[0]!.texto) && !/No marcó/.test(lunes[0]!.texto))
  mostrar(lunes)
  await marcar(carlos.id, 'Carlos Fuentes Muñoz', '16')
  await marcar(ana.id, 'Ana Rivas Lagos', '16')
  const vino = await dar(obra, en('16', '12:00'))
  nota('si marca estando ausente, le pregunta al contratista', vino.length === 1 && vino[0]!.paraEmpresaId === obra.contratista.id && (await sinLaConstructora(vino)))
  mostrar(vino)
  nota('si el último día con asistencia vino, ya volvió: no le recuerda que vuelve', (await dar(obra, en('18', '09:00'))).length === 0)
  await marcar(ana.id, 'Ana Rivas Lagos', '17')
  const regreso = await dar(obra, en('18', '09:01'))
  nota('el último día recuerda el regreso del lunes', regreso.length === 2 && regreso.every((a) => /lunes 21/.test(a.asunto)))
  mostrar(regreso)
  nota('el lunes, sin asistencia todavía, no supone nada', (await dar(obra, en('21', '11:30'))).length === 0)
  await marcar(ana.id, 'Ana Rivas Lagos', '21')
  const noVino = await dar(obra, en('21', '11:31'))
  nota('llegó la asistencia y no está: pregunta al contratista, no al trabajador', noVino.length === 1 && noVino[0]!.paraEmpresaId === obra.contratista.id)
  mostrar(noVino)

  // Estaba con licencia: se registra con el folio y queda lista sin firma.
  const licencia = await registrar(carlos.id, 'Carlos Fuentes Muñoz', { clase: 'licencia', desde: '2026-12-21', hasta: '2026-12-23', folio: '3-1234567', dias: 3, registradaEn: en('21', '12:00').toISOString() }, en('21', '12:00'), null)
  const registrada = await dar(obra, en('21', '12:01'), [acordada(licencia.id, carlos.id, '2026-12-21')])
  nota('la licencia queda lista con el folio, y la constructora no sabe que es una licencia', registrada.length === 1 && !/licencia|folio|médic/i.test(registrada[0]!.texto))
  mostrar(registrada)
  nota('mientras dura no pregunta más', (await dar(obra, en('22', '12:00'))).length === 0)
  const fin = await dar(obra, en('23', '09:00'))
  nota('al terminar la licencia le recuerda al contratista y no le escribe al trabajador', fin.length === 1 && fin[0]!.paraEmpresaId === obra.contratista.id)
  mostrar(fin)
  await db.registroDia.create({ data: { obraId: obra.id, asignacionId: ana.id, rut: '11111111-1', nombre: 'Ana Rivas Lagos', fecha: new Date('2026-11-10T00:00:00Z'), enFicha: false, enAsistencia: true } })
  await cerrarNoviembre(obra, nota, { nombre: 'Carlos Fuentes Muñoz', rut: '12345678-5' }, async () => {
    const tardia = await registrar(carlos.id, 'Carlos Fuentes Muñoz', { clase: 'licencia', desde: '2026-11-02', hasta: '2026-11-30', folio: '3-7654321', dias: 20, registradaEn: en('23', '10:00').toISOString() }, en('23', '10:00'), null)
    await dar(obra, en('23', '10:01'), [acordada(tardia.id, carlos.id, '2026-12-23')])
  })

  // Enero: vacaciones pegadas a un permiso, y lo demás que se cruza con una ausencia.
  const marta = await crear('Marta Díaz Pino', '22222222-2')
  const enPapel = { folio: '', enPapel: true, registradaEn: en('30', '10:00').toISOString() }
  const suyas = await registrar(marta.id, 'Marta Díaz Pino', { ...enPapel, clase: 'vacaciones', desde: '2027-01-04', hasta: '2027-01-08', dias: 5 }, en('30', '10:00'), null)
  await registrar(marta.id, 'Marta Díaz Pino', { ...enPapel, clase: 'permiso', desde: '2027-01-11', hasta: '2027-01-12', dias: 2 }, en('30', '10:00'), null)
  await db.aviso.create({
    data: { clave: `dia-faltante:${marta.id}:2027-01-04`, tipo: 'escalamiento', obraId: obra.id, contratoMarcoId: obra.marcoId, asignacionId: marta.id, paraEmpresaId: obra.mandante.id, asunto: 'Reclamo', texto: 'Reclamo' },
  })
  const pegadas = await dar(obra, en('2027-01-05', '09:00'), [acordada(suyas.id, marta.id, '2027-01-05')])
  nota('con un permiso pegado a las vacaciones, el regreso es después de los dos', pegadas.length === 1 && /Vuelve el miércoles 13/.test(pegadas[0]!.texto))
  nota('y le dice a la constructora que no calza con el día que la persona reclamó', /reclamó que trabajó el lunes 4/.test(pegadas[0]!.texto))
  mostrar(pegadas)
  await marcar(marta.id, 'Marta Díaz Pino', '2027-01-05', true)
  const declarada = await dar(obra, en('2027-01-05', '10:30'))
  nota('si el contratista la declara en la ficha estando ausente, se lo pregunta', declarada.length === 1 && /está en su ficha/.test(declarada[0]!.asunto) && (await sinLaConstructora(declarada)))
  mostrar(declarada)
  await marcar(ana.id, 'Ana Rivas Lagos', '2027-01-06')
  const enero = await dar(obra, en('2027-01-06', '18:00'))
  nota('el cierre del día dice hasta cuándo falta de corrido', /Marta Díaz Pino \(hasta el martes 12 de enero\)/.test(enero[0]?.texto ?? ''))
  nota('al terminar las vacaciones no dice que vuelve', (await dar(obra, en('2027-01-08', '09:00'))).length === 0)
  const ingreso = (estado: 'aprobado' | 'rechazado') => db.asignacion.update({ where: { id: marta.id }, data: { ingreso: estado } })
  await ingreso('rechazado')
  nota('a quien ya no está habilitada no se le escribe que vuelve', (await dar(obra, en('2027-01-12', '09:00'))).length === 0)
  await ingreso('aprobado')
  const contrato = await db.documento.create({
    data: { obraId: obra.id, contratoMarcoId: obra.marcoId, asignacionId: marta.id, tipo: 'contrato_trabajo', nombre: 'Contrato', leidoEn: new Date(), lectura: CONTRATO_HASTA('2027-01-12') },
  })
  nota('si su contrato termina ese día, tampoco', (await dar(obra, en('2027-01-12', '09:01'))).length === 0)
  await db.documento.delete({ where: { id: contrato.id } })
  const vuelve = await dar(obra, en('2027-01-12', '09:02'))
  nota('al terminar la última, sí', vuelve.length === 2 && vuelve.every((a) => /miércoles 13/.test(a.asunto)))
  mostrar(vuelve)
  const termino = await ausenciasParaElTermino(carlos.id, '2026-12-22', '2026-12-31')
  nota('al revisar una desvinculación mira la licencia en curso y lo ya justificado', termino.ausenciaEnCurso?.impide === true && termino.diasYaJustificados.length === 3)

  // Febrero: la única persona con algo registrado estuvo ausente todo el mes y nadie marcó.
  nota('sin marcas ni ausencias en el mes, no recuerda los papeles', (await dar(obra, en('2027-03-05', '09:00'))).length === 0)
  await registrar(marta.id, 'Marta Díaz Pino', { ...enPapel, clase: 'permiso', desde: '2027-02-01', hasta: '2027-02-28', dias: 20 }, en('30', '10:00'), null)
  const papeles = await dar(obra, en('2027-03-05', '09:01'))
  nota('con la gente ausente todo el mes, igual le recuerda los papeles', papeles.length === 1 && papeles[0]!.paraEmpresaId === obra.contratista.id && /1 persona tuvo una ausencia justificada/.test(papeles[0]!.texto) && !/permiso/i.test(papeles[0]!.texto))
  mostrar(papeles)
  nota('y no se repite', (await dar(obra, en('2027-03-08', '09:00'))).length === 0)
  nota('el día 10 todavía no le avisa a la constructora', (await dar(obra, en('2027-03-10', '18:00'))).length === 0)
  const delMes = (clase: 'f30_1' | 'planilla_cotizaciones') =>
    db.documento.create({
      data: {
        obraId: obra.id, contratoMarcoId: obra.marcoId, tipo: clase === 'f30_1' ? 'otro' : clase, nombre: clase, fecha: new Date('2027-02-01T00:00:00Z'), leidoEn: new Date(),
        lectura: {
          clase, periodo: '2027-02', empresa: obra.contratista.razonSocial, empresaRut: obra.contratista.rut, obra: 'Edificio Torre B', encabezado: { pagina: 1, texto: 'Febrero de 2027' }, deudas: [],
          filas: clase === 'f30_1' ? [] : [{ nombre: 'Marta Díaz Pino', rut: '22222222-2', dias: '30', monto: '270000', ilegibles: [], pagina: 1, texto: 'Marta Díaz Pino 30' }],
        },
      },
    })
  const sinPapeles = await dar(obra, en('2027-03-11', '09:00'))
  nota('el 11, si no llegaron, le avisa a la constructora sin proponer retener', sinPapeles.length === 1 && sinPapeles[0]!.paraEmpresaId === obra.mandante.id && /Falta el certificado F30-1[^]*Falta la planilla[^]*no propongo retener/.test(sinPapeles[0]!.texto) && !/permiso/i.test(sinPapeles[0]!.texto))
  mostrar(sinPapeles)
  nota('y no se repite', (await dar(obra, en('2027-03-12', '09:00'))).length === 0)
  nota('no queda ninguna propuesta de retención de ese mes', (await db.propuesta.count({ where: { obraId: obra.id, estado: 'pendiente' } })) === 0)
  const entregados = [(await delMes('f30_1')).id, (await delMes('planilla_cotizaciones')).id]
  const cuadrado = await dar(obra, en('2027-03-12', '10:00'), [
    { clave: `examen-febrero:${obra.id}`, evento: { tipo: 'cierre_de_mes_recibido', obraId: obra.id, porCuentaDe: { rol: 'contratista', empresaId: obra.contratista.id }, contratoMarcoId: obra.marcoId, periodo: '2027-02', documentos: entregados } },
  ])
  nota('cuando los sube, el mes cuadra y dice que nadie marcó por sus ausencias', cuadrado.length === 1 && /Nadie marcó asistencia ese mes/.test(cuadrado[0]!.texto))
  mostrar(cuadrado)

  // Marzo: subió solo el F30-1.
  await registrar(marta.id, 'Marta Díaz Pino', { ...enPapel, clase: 'permiso', desde: '2027-03-01', hasta: '2027-03-31', dias: 23 }, en('30', '10:00'), null)
  const { id: soloF30, lectura } = await delMes('f30_1')
  await db.documento.update({ where: { id: soloF30 }, data: { fecha: new Date('2027-03-01T00:00:00Z'), lectura: { ...(lectura as object), periodo: '2027-03' } } })
  const { id: llego } = await encolar(db, { tipo: 'cierre_de_mes_recibido', obraId: obra.id, porCuentaDe: { rol: 'contratista', empresaId: obra.contratista.id }, contratoMarcoId: obra.marcoId, periodo: '2027-03', documentos: [soloF30] }, `examen-marzo:${obra.id}`)
  nota('mientras no se revisa lo que llegó, no avisa', (await dar(obra, en('2027-04-12', '12:00'))).length === 0)
  const enRevision = await db.evento.update({ where: { id: llego }, data: { estado: 'terminado' } })
  const marco = await db.contratoMarco.findUniqueOrThrow({ where: { id: obra.marcoId }, include: { obra: true, contratista: true } })
  const contexto = { evento: eventoDesdeFila(enRevision), marco, porAvisar: new Set() } as unknown as Contexto
  await cerrarMes(contexto, '2027-03', '2027-04-12')
  nota('aunque lleguen tarde y a medias, no propone retener', !contexto.retencion)
  const aMedias = await dar(obra, en('2027-04-12', '12:01'))
  nota('si llegó solo uno, dice cuál falta', aMedias.length === 1 && /Falta la planilla/.test(aMedias[0]!.texto) && !/Falta el certificado/.test(aMedias[0]!.texto))
  mostrar(aMedias)

  const bitacora = await db.bitacora.findMany({ where: { AND: [laConstructora.bitacora, { obraId: obra.id }] } })
  nota('la bitácora que lee la constructora no dice de qué se trata', !/vacaciones|licencia|folio/i.test(JSON.stringify(bitacora)))
}

/** Una licencia de todo noviembre que recién se registra cuando el mes ya se cruzó. */
async function cerrarNoviembre(
  obra: Obra,
  nota: (linea: string, bien?: boolean) => void,
  ausente: { nombre: string; rut: string },
  registrarLicencia: () => Promise<unknown>,
) {
  const texto = `${ausente.nombre} 30`
  const ficha = {
    clase: 'planilla_cotizaciones',
    periodo: '2026-11',
    empresa: obra.contratista.razonSocial,
    empresaRut: obra.contratista.rut,
    obra: '',
    encabezado: { pagina: 1, texto: 'Noviembre de 2026' },
    deudas: [],
    filas: [{ ...ausente, dias: '30', monto: '270000', ilegibles: [], pagina: 1, texto }],
  }
  const { id: planilla } = await db.documento.create({
    data: { obraId: obra.id, contratoMarcoId: obra.marcoId, tipo: 'planilla_cotizaciones', nombre: 'Planilla', fecha: new Date('2026-11-01T00:00:00Z'), leidoEn: new Date(), lectura: ficha },
  })
  const marco = await db.contratoMarco.findUniqueOrThrow({ where: { id: obra.marcoId }, include: { obra: true, contratista: true } })
  const cruzar = async (vez: number) => {
    const { id } = await encolar(
      db,
      { tipo: 'cierre_de_mes_recibido', obraId: obra.id, porCuentaDe: { rol: 'contratista', empresaId: obra.contratista.id }, contratoMarcoId: obra.marcoId, periodo: '2026-11', documentos: [planilla] },
      `examen-mes:${obra.id}:${vez}`,
    )
    const fila = await db.evento.update({ where: { id }, data: { estado: 'terminado' } })
    const contexto = { evento: eventoDesdeFila(fila), marco, porAvisar: new Set() } as unknown as Contexto
    return (await cerrarMes(contexto, '2026-11', '2026-12-23')).hallazgos.map((h) => h.regla)
  }
  const abiertos = () => db.hallazgo.count({ where: { obraId: obra.id, regla: 'cotizado_sin_asistencia', estado: 'abierto' } })
  nota('cotizado y sin marcar en todo noviembre: se pregunta', (await cruzar(1)).includes('cotizado_sin_asistencia') && (await abiertos()) === 1)
  // Ese mes había plata retenida y la pregunta por la licencia era lo único abierto.
  const { eventoId } = await db.hallazgo.findFirstOrThrow({ where: { obraId: obra.id, regla: 'cotizado_sin_asistencia' } })
  await db.hallazgo.updateMany({ where: { obraId: obra.id, cruce: 'practica_pago', regla: { not: 'cotizado_sin_asistencia' } }, data: { estado: 'resuelto' } })
  await db.propuesta.create({ data: { tipo: 'retencion', estado: 'aprobada', obraId: obra.id, contratoMarcoId: obra.marcoId, monto: 100000, fundamento: 'Examen', eventoId } })
  await registrarLicencia()
  nota('como era lo último del mes, queda pedido proponer que se devuelva lo retenido', (await db.evento.count({ where: { obraId: obra.id, tipo: 'retencion_regularizada' } })) === 1)
  nota('llega la licencia de ese mes y la pregunta se cierra sola', (await abiertos()) === 0)
  nota('al volver a cruzar el mes no se pregunta de nuevo', !(await cruzar(2)).includes('cotizado_sin_asistencia'))
}

export async function correrAusencias(almacen: string): Promise<boolean> {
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
    lineas.push(`  MAL  error: ${(error as Error).stack}`)
  } finally {
    await db.firmaElectronica.deleteMany({ where: { documento: { obraId: obra.id } } })
    await borrarObra(obra)
  }
  console.log(`\n${acierta ? 'ACIERTA' : 'FALLA  '}  los permisos, vacaciones y faltas\n${lineas.join('\n')}`)
  return acierta
}
