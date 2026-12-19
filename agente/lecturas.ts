import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { db } from '../lib/db'
import { esFecha } from '../lib/reglas'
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
  await db.documento.update({
    where: { id: documento.id },
    data: { lectura: ficha, leidoEn: new Date() },
  })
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

/** Reglas del contrato marco. Si todavía no se ha leído, se lee ahora. */
export async function reglasDelMarco({ marco }: Contexto, documentoId?: string) {
  const documento = await db.documento.findFirst({
    where: { id: documentoId, contratoMarcoId: marco.id, asignacionId: null, tipo: 'contrato_marco' },
    orderBy: { creadoEn: 'desc' },
  })
  if (!documento) throw new Error('El contrato marco no tiene un documento subido.')
  if (documento.lectura) {
    return { documentoId: documento.id, ficha: FichaContratoMarco.parse(documento.lectura) }
  }

  const ficha = await leerContratoMarco(await abrirArchivo(documento))
  const dato = (campo: CampoDeMarco) => ficha.datos.find((d) => d.campo === campo)?.valor
  const fecha = (campo: CampoDeMarco) => {
    const valor = dato(campo)
    return valor && esFecha(valor) ? new Date(`${valor}T00:00:00Z`) : null
  }
  await db.$transaction([
    db.documento.update({
      where: { id: documento.id },
      data: { lectura: ficha, leidoEn: new Date() },
    }),
    db.contratoMarco.update({
      where: { id: marco.id },
      data: {
        reglas: ficha,
        faena: dato('faena') ?? null,
        fechaInicio: fecha('fecha_inicio'),
        fechaTermino: fecha('fecha_termino'),
        // Un contrato marco nuevo trae reglas nuevas: las partes las confirman otra vez.
        reglasConfirmadasPorMandanteEn: null,
        reglasConfirmadasPorContratistaEn: null,
      },
    }),
  ])
  return { documentoId: documento.id, ficha }
}
