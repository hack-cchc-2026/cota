import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { borrar } from '../lib/almacen'
import { db } from '../lib/db'
import { esFecha, reunirMarco } from '../lib/reglas'
import {
  FichaAsistencia,
  FichaContratoMarco,
  FichaMensual,
  FichaTrabajador,
  type CampoDeMarco,
} from '../lib/tipos'
import type { Documento } from '../prisma/generated/client'
import type { Contexto } from './contexto'
import {
  leerAsistencia,
  leerContratoMarco,
  leerDeTrabajador,
  leerMensual,
  type Archivo,
} from './lector'
import { ANTECEDENTES, sonAntecedentes } from './resguardo'

async function abrirArchivo(documento: Documento): Promise<Archivo> {
  if (!documento.ruta || !documento.mime) throw new Error('El documento no tiene archivo.')
  const almacen = path.resolve(process.env['ALMACEN_DIR'] || './uploads')
  return { contenido: await readFile(path.join(almacen, documento.ruta)), mime: documento.mime }
}

/** Un documento ya leído no se vuelve a leer: un evento reintentado sigue donde quedó. */
export async function fichaDeTrabajador(documento: Documento): Promise<FichaTrabajador> {
  // Ni siquiera se abre.
  if (sonAntecedentes(documento.nombre)) return ANTECEDENTES
  if (documento.lectura) return FichaTrabajador.parse(documento.lectura)
  const ficha = await leerDeTrabajador(await abrirArchivo(documento))
  // Un certificado con otro nombre de archivo se reconoce recién al leerlo: no queda guardado.
  const esAntecedentes = ficha === ANTECEDENTES
  await db.documento.update({
    where: { id: documento.id },
    data: {
      lectura: ficha,
      leidoEn: new Date(),
      ...(esAntecedentes && { ruta: null, mime: null }),
    },
  })
  if (esAntecedentes) await borrar(documento.ruta)
  return ficha
}

export async function fichaDeAsistencia(documento: Documento): Promise<FichaAsistencia> {
  if (documento.lectura) return FichaAsistencia.parse(documento.lectura)
  const ficha = await leerAsistencia(await abrirArchivo(documento))
  await db.documento.update({
    where: { id: documento.id },
    data: { lectura: ficha, leidoEn: new Date() },
  })
  return ficha
}

export async function fichaMensual(documento: Documento): Promise<FichaMensual> {
  if (documento.lectura) return FichaMensual.parse(documento.lectura)
  const ficha = await leerMensual(await abrirArchivo(documento))
  await db.documento.update({
    where: { id: documento.id },
    data: { lectura: ficha, leidoEn: new Date() },
  })
  return ficha
}

/** El contrato marco y sus anexos ya leídos, del más antiguo al más nuevo. */
export async function marcoLeido(contratoMarcoId: string) {
  const documentos = await db.documento.findMany({
    where: { contratoMarcoId, asignacionId: null, tipo: 'contrato_marco', leidoEn: { not: null } },
    orderBy: { creadoEn: 'asc' },
  })
  return documentos.map((d) => ({
    documentoId: d.id,
    ficha: FichaContratoMarco.parse(d.lectura),
  }))
}

/** Lee un contrato marco o un anexo. Si cambia las reglas, las partes las confirman otra vez. */
export async function fichaDeMarco(documento: Documento, contratoMarcoId: string) {
  if (documento.lectura) return FichaContratoMarco.parse(documento.lectura)
  const ficha = await leerContratoMarco(await abrirArchivo(documento))
  const vigente = reunirMarco([
    ...(await marcoLeido(contratoMarcoId)),
    { documentoId: documento.id, ficha },
  ])
  // Un anexo sin firmar, o un papel que no es el contrato, no cambia nada.
  const cuenta =
    vigente &&
    (vigente.documentoId === documento.id ||
      vigente.ficha.datos.some((d) => d.documentoId === documento.id))
  const dato = (campo: CampoDeMarco) => vigente?.ficha.datos.find((d) => d.campo === campo)?.valor
  const fecha = (campo: CampoDeMarco) => {
    const valor = dato(campo)
    return valor && esFecha(valor) ? new Date(`${valor}T00:00:00Z`) : null
  }
  await db.$transaction([
    db.documento.update({
      where: { id: documento.id },
      data: { lectura: ficha, leidoEn: new Date() },
    }),
    ...(cuenta
      ? [
          db.contratoMarco.update({
            where: { id: contratoMarcoId },
            data: {
              reglas: vigente.ficha,
              faena: dato('faena') ?? null,
              fechaInicio: fecha('fecha_inicio'),
              fechaTermino: fecha('fecha_termino'),
              reglasConfirmadasPorMandanteEn: null,
              reglasConfirmadasPorContratistaEn: null,
            },
          }),
        ]
      : []),
  ])
  return ficha
}

/** Reglas con que se mide a los trabajadores. Si todavía no se ha leído el contrato, se lee ahora. */
export async function reglasDelMarco({ marco }: Contexto) {
  const vigente = reunirMarco(await marcoLeido(marco.id))
  if (vigente) return vigente
  const documento = await db.documento.findFirst({
    where: { contratoMarcoId: marco.id, asignacionId: null, tipo: 'contrato_marco', leidoEn: null },
    orderBy: { creadoEn: 'desc' },
  })
  if (documento) await fichaDeMarco(documento, marco.id)
  const ahora = documento && reunirMarco(await marcoLeido(marco.id))
  if (!ahora) throw new Error('Todavía no hay un contrato marco que se pueda usar.')
  return ahora
}
