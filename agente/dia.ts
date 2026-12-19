import { z } from 'zod'
import { db } from '../lib/db'
import {
  contieneFrase,
  cruzarDia,
  formatearRut,
  reunirMarco,
  type PendienteDelDia,
  type Presencia,
  type ReglaDelDia,
} from '../lib/reglas'
import {
  Evidencia,
  FichaAsistencia,
  FichaTrabajador,
  type CampoDeMarco,
  type Cita,
  type FilaAsistencia,
  type Hallazgo,
} from '../lib/tipos'
import type { Documento } from '../prisma/generated/client'
import { FAENAS } from './contenido'
import type { Contexto } from './contexto'
import { marcoLeido } from './lecturas'

type Hoja = { documentoId: string; ficha: FichaAsistencia }
type HallazgoAGuardar = Hallazgo & { registroDiaId: string | null }

// A quién se le avisa cada problema, según agente/instrucciones/07-control-diario.md.
const AVISAR: Record<ReglaDelDia, ('contratista' | 'mandante')[]> = {
  no_habilitado: ['contratista', 'mandante'],
  contrato_vencido: ['contratista', 'mandante'],
  observado_en_obra: ['contratista', 'mandante'],
  fuera_de_horario: ['mandante'],
  solo_en_ficha: ['contratista'],
  solo_en_asistencia: ['contratista'],
  otra_faena: ['contratista'],
  no_se_lee: ['mandante'],
}

export const comoFecha = (fecha: string) => new Date(`${fecha}T00:00:00Z`)
const comoTexto = (fecha: Date | null) => fecha?.toISOString().slice(0, 10) ?? null

/** El RUT de la fila, o null si la fila no se puede usar sin adivinar. */
function rutDe(fila: FilaAsistencia): string | null {
  return fila.ilegibles.some((campo) => campo !== 'salida') ? null : formatearRut(fila.rut)
}

/** Deja en los registros del día quién marcó. No toca lo que declaró el contratista. */
export async function registrarMarcas(obraId: string, fecha: string, { documentoId, ficha }: Hoja) {
  const dia = comoFecha(fecha)
  const [asignaciones, registros] = await Promise.all([
    db.asignacion.findMany({
      where: { contratoMarco: { obraId } },
      include: { trabajador: true },
    }),
    db.registroDia.findMany({ where: { obraId, fecha: dia } }),
  ])
  for (const fila of ficha.filas) {
    const rut = rutDe(fila)
    if (!rut || !(fila.entrada || fila.salida)) continue
    const suyas = asignaciones.filter((a) => a.trabajador.rut && formatearRut(a.trabajador.rut) === rut)
    const asignacion = suyas.find((a) => a.ingreso === 'aprobado') ?? suyas[0]
    const marca = {
      enAsistencia: true,
      asistenciaDocumentoId: documentoId,
      horaEntrada: fila.entrada || null,
      horaSalida: fila.salida || null,
    }
    const registro = registros.find((r) => formatearRut(r.rut) === rut)
    if (registro) {
      await db.registroDia.update({
        where: { id: registro.id },
        data: { ...marca, asignacionId: registro.asignacionId ?? asignacion?.id },
      })
    } else {
      await db.registroDia.create({
        data: {
          ...marca,
          obraId,
          fecha: dia,
          rut: asignacion?.trabajador.rut ?? rut,
          nombre: asignacion?.trabajador.nombre ?? fila.nombre,
          asignacionId: asignacion?.id,
        },
      })
    }
  }
}

/**
 * De qué contrato marco son los desconocidos de una hoja: el de la empresa que nombra o, si no
 * nombra ninguna, el único que tiene gente en ella. null si no se puede saber.
 */
async function duenoDeLaHoja(obraId: string, { ficha }: Hoja): Promise<string | null> {
  const marcos = await db.contratoMarco.findMany({
    where: { obraId },
    include: { contratista: true, asignaciones: { include: { trabajador: true } } },
  })
  const rutEmpresa = formatearRut(ficha.empresaRut)
  if (rutEmpresa || ficha.empresa) {
    const suyos = marcos.filter(
      ({ contratista }) =>
        (rutEmpresa && formatearRut(contratista.rut) === rutEmpresa) ||
        (ficha.empresa &&
          (contieneFrase(contratista.razonSocial, ficha.empresa) ||
            contieneFrase(ficha.empresa, contratista.razonSocial))),
    )
    return suyos.length === 1 ? suyos[0]!.id : null
  }
  const ruts = new Set(ficha.filas.map(rutDe).filter((rut) => rut !== null))
  const conGente = marcos.filter((marco) =>
    marco.asignaciones.some(({ trabajador: { rut } }) => {
      const propio = rut && formatearRut(rut)
      return propio && ruts.has(propio)
    }),
  )
  return conGente.length === 1 ? conGente[0]!.id : null
}

async function hojasDelDia(obraId: string, fecha: string) {
  const documentos = await db.documento.findMany({
    where: { obraId, tipo: 'asistencia', fecha: comoFecha(fecha) },
    orderBy: { creadoEn: 'desc' },
  })
  // Una hoja de otro día o sin nadie se rechazó al llegar: no cuenta como asistencia de este.
  const leidas = documentos
    .filter((d) => d.lectura)
    .map((d) => ({ documentoId: d.id, marcoId: d.contratoMarcoId, ficha: FichaAsistencia.parse(d.lectura) }))
    .filter(({ ficha }) => ficha.filas.length > 0 && (!ficha.fecha || ficha.fecha === fecha))
  return Promise.all(
    leidas.map(async ({ marcoId, ...hoja }) => {
      // El libro de un contratista ya dice de quién es; el archivo de toda la obra, no.
      return { ...hoja, marcoId: marcoId ?? (await duenoDeLaHoja(obraId, hoja)) }
    }),
  )
}

/** Los contratos marco que tienen algo que cruzar ese día, y los desconocidos sin contratista. */
export async function repartoDelDia(obraId: string, fecha: string) {
  const [hojas, registros] = await Promise.all([
    hojasDelDia(obraId, fecha),
    db.registroDia.findMany({
      where: { obraId, fecha: comoFecha(fecha) },
      include: { asignacion: true, fichaDiaria: true },
    }),
  ])
  const marcoDe = (r: (typeof registros)[number]) =>
    r.asignacion?.contratoMarcoId ??
    r.fichaDiaria?.contratoMarcoId ??
    hojas.find((h) => h.documentoId === r.asistenciaDocumentoId)?.marcoId ??
    null
  const marcos = [...registros.map(marcoDe), ...hojas.map((h) => h.marcoId)]
  return {
    marcoIds: [...new Set(marcos.filter((id) => id !== null))],
    sinContratista: registros.filter((r) => r.enAsistencia && marcoDe(r) === null),
  }
}

type DocumentosLeidos = Pick<Documento, 'id' | 'lectura'>[]

/** Función y último día de trabajo según los papeles: manda el anexo firmado más nuevo. */
function segunPapeles(documentos: DocumentosLeidos, terminoDelMarco: string | null) {
  const leidos = documentos.flatMap(({ id, lectura }) =>
    lectura ? [{ documentoId: id, ficha: FichaTrabajador.parse(lectura) }] : [],
  )
  const firmados = leidos.filter(
    ({ ficha }) =>
      ficha.tipo === 'anexo' &&
      (['trabajador', 'empleador'] as const).every((quien) =>
        ficha.firmas.some((f) => f.quien === quien && f.presente),
      ),
  )
  const contrato = leidos.find(({ ficha }) => ficha.tipo === 'contrato_trabajo')
  const buscar = (campo: 'funcion' | 'fecha_termino') => {
    for (const { documentoId, ficha } of [...firmados, ...(contrato ? [contrato] : [])]) {
      const dato = ficha.datos.find((d) => d.campo === campo)
      if (dato) return { documentoId, ...dato }
    }
    return null
  }
  const funcion = buscar('funcion')
  const terminos = [buscar('fecha_termino')?.valor, terminoDelMarco].filter((f) => f != null)
  return {
    funcion: funcion && cita(funcion.documentoId, funcion),
    hasta: terminos.sort()[0] ?? null,
  }
}

const cita = (documentoId: string, { pagina, texto }: { pagina: number; texto: string }): Cita => ({
  clase: 'cita',
  documentoId,
  pagina,
  texto,
})

export async function evaluarDia({ marco }: Contexto, fecha: string) {
  const [hojas, ficha, registros, leidos] = await Promise.all([
    hojasDelDia(marco.obraId, fecha),
    db.fichaDiaria.findUnique({
      where: { contratoMarcoId_fecha: { contratoMarcoId: marco.id, fecha: comoFecha(fecha) } },
    }),
    db.registroDia.findMany({
      where: { obraId: marco.obraId, fecha: comoFecha(fecha) },
      include: {
        asignacion: {
          include: {
            documentos: { where: { origen: 'subido' }, orderBy: { creadoEn: 'desc' } },
          },
        },
      },
    }),
    marcoLeido(marco.id),
  ])

  const reglas = reunirMarco(leidos)
  const delMarco = (campo: CampoDeMarco) => {
    const dato = reglas?.ficha.datos.find((d) => d.campo === campo)
    return reglas && dato
      ? { nombre: dato.valor, cita: cita(dato.documentoId ?? reglas.documentoId, dato) }
      : null
  }

  const personas = registros
    .filter((r) =>
      r.asignacion
        ? r.asignacion.contratoMarcoId === marco.id
        : (ficha && r.fichaDiariaId === ficha.id) ||
          hojas.some((h) => h.documentoId === r.asistenciaDocumentoId && h.marcoId === marco.id),
    )
    .map((r): Presencia => {
      const hoja = hojas.find((h) => h.documentoId === r.asistenciaDocumentoId)
      const fila = hoja?.ficha.filas.find((f) => rutDe(f) === formatearRut(r.rut))
      return {
        registroDiaId: r.id,
        nombre: r.nombre,
        rut: r.rut,
        marca:
          r.enAsistencia && hoja && fila
            ? {
                entrada: r.horaEntrada,
                salida: r.horaSalida,
                cita: cita(hoja.documentoId, fila),
              }
            : null,
        declarada: r.enFicha ? { faena: r.faenaDeclarada } : null,
        contrato: r.asignacion && {
          ingresoAprobado: r.asignacion.ingreso === 'aprobado',
          apto: r.asignacion.veredicto === 'apto',
          ...segunPapeles(r.asignacion.documentos, comoTexto(marco.fechaTermino)),
        },
      }
    })

  // Una hoja sin dueño claro puede traer gente de este contratista.
  const suyas = hojas.filter((h) => h.marcoId === marco.id || h.marcoId === null)
  const { hallazgos, pendientes } = cruzarDia({
    fecha,
    personas,
    asistenciaId: suyas[0]?.documentoId ?? null,
    sinLeer: suyas.flatMap(({ ficha }) =>
      ficha.filas
        .filter((f) => !rutDe(f) && (f.entrada || f.salida || f.ilegibles.length > 0))
        .map((f) => (f.ilegibles.includes('nombre') ? '' : f.nombre)),
    ),
    hayFicha: ficha?.cerradaEn != null,
    horario: delMarco('horario_obra')?.cita ?? null,
    faena: delMarco('faena'),
    faenas: FAENAS,
  })

  const ilegibles = hojas
    .filter((h) => h.marcoId === marco.id)
    .flatMap(({ documentoId, ficha }) =>
      ficha.filas
        .filter((f) => f.ilegibles.length > 0 || (!rutDe(f) && (f.entrada || f.salida)))
        .map((f): HallazgoAGuardar & { regla: ReglaDelDia } => ({
          origen: 'codigo',
          regla: 'no_se_lee',
          registroDiaId: null,
          gravedad: 'observado',
          descripcion: `En la asistencia no se lee bien ${
            f.ilegibles.length > 0 ? f.ilegibles.join(' ni ') : `el RUT «${f.rut}»`
          } de la fila «${f.texto}».`,
          evidencias: [cita(documentoId, f)],
          arreglo: null,
        })),
    )

  return {
    hayFicha: ficha?.cerradaEn != null,
    hojaIds: hojas.map((h) => h.documentoId),
    hallazgos: [...hallazgos, ...ilegibles],
    pendientes,
  }
}

export function guardarHallazgos({ marco, evento }: Contexto, hallazgos: HallazgoAGuardar[]) {
  return Promise.all(
    hallazgos.map(async ({ arreglo, registroDiaId, ...hallazgo }) => {
      const registro = registroDiaId
        ? await db.registroDia.findUniqueOrThrow({ where: { id: registroDiaId } })
        : null
      return db.hallazgo.create({
        data: {
          ...hallazgo,
          cruce: 'papel_practica',
          obraId: marco.obraId,
          contratoMarcoId: marco.id,
          asignacionId: registro?.asignacionId,
          registroDiaId,
          eventoId: evento.id,
          arregloTipo: arreglo?.tipo,
          arregloResumen: arreglo?.resumen,
        },
      })
    }),
  )
}

/**
 * Cruza el día, guarda lo nuevo y cierra lo que se aclaró. Lo que ya estaba abierto por un evento
 * anterior no se repite, así la ficha no vuelve a avisar lo que ya se avisó con la asistencia.
 */
export async function cruzarYGuardar(contexto: Contexto, fecha: string) {
  const { evento, marco } = contexto
  const { hayFicha, hojaIds, hallazgos, pendientes } = await evaluarDia(contexto, fecha)
  const delDia = { contratoMarcoId: marco.id, cruce: 'papel_practica' as const }

  // Si el evento se reintenta, sus borradores y hallazgos se hacen de nuevo.
  await db.documento.deleteMany({
    where: {
      contratoMarcoId: marco.id,
      origen: 'redactado',
      enviadoAFirmaEn: null,
      firmas: { none: {} },
      arreglaHallazgos: { some: { eventoId: evento.id } },
    },
  })
  await db.hallazgo.deleteMany({ where: { ...delDia, eventoId: evento.id } })

  const abiertos = (
    await db.hallazgo.findMany({
      where: {
        ...delDia,
        estado: 'abierto',
        OR: [{ registroDia: { fecha: comoFecha(fecha) } }, { registroDiaId: null }],
      },
    })
  ).filter(
    (h) =>
      h.registroDiaId ||
      z.array(Evidencia).parse(h.evidencias).some((e) => hojaIds.includes(e.documentoId ?? '')),
  )
  type ConClave = { regla: string; registroDiaId: string | null; descripcion?: string }
  const clave = (h: ConClave) => `${h.regla}:${h.registroDiaId ?? h.descripcion}`
  const actuales = new Set([...hallazgos, ...pendientes].map(clave))
  const aclarados = abiertos.filter((h) => !actuales.has(clave(h)))
  await db.hallazgo.updateMany({
    where: { id: { in: aclarados.map((h) => h.id) } },
    data: { estado: 'resuelto', resueltoEn: new Date() },
  })

  const conocidos = new Set(abiertos.map(clave))
  const sinAvisar = <T extends ConClave>(lista: T[]) =>
    lista.filter((h) => !conocidos.has(clave(h)))
  const nuevos = sinAvisar(hallazgos)
  await guardarHallazgos(contexto, nuevos)
  for (const { regla } of nuevos) AVISAR[regla].forEach((quien) => contexto.porAvisar.add(quien))
  const porJuzgar: PendienteDelDia[] = sinAvisar(pendientes)
  for (const pendiente of porJuzgar) {
    contexto.pendientesDelDia.set(pendiente.registroDiaId, pendiente)
  }
  return { hayFicha, nuevos, pendientes: porJuzgar }
}
