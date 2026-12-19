import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { eventoDesdeFila, procesarEvento } from '../agente/procesar'
import { db } from '../lib/db'
import type { TipoDocumento } from '../prisma/generated/enums'
import { cargarContratoMarco } from './casos'

export type Obra = Awaited<ReturnType<typeof montarObra>>

/** Una obra de prueba que se borra al terminar. */
export async function montarObra(almacen: string) {
  const marca = randomUUID()
  const empresa = (tipo: 'mandante' | 'contratista', razonSocial: string) =>
    db.empresa.create({ data: { tipo, rut: `examen-${tipo}-${marca}`, razonSocial } })
  const mandante = await empresa('mandante', 'Constructora Andes SpA')
  const contratista = await empresa('contratista', 'Pinturas Soto Limitada')
  const obra = await db.obra.create({
    data: {
      mandanteId: mandante.id,
      nombre: 'Edificio Torre B',
      contratosMarco: { create: { contratistaId: contratista.id } },
    },
    include: { contratosMarco: true },
  })
  return { id: obra.id, mandante, contratista, marcoId: obra.contratosMarco[0]!.id, almacen }
}

export async function borrarObra({ id: obraId, mandante }: Obra) {
  const marcos = await db.contratoMarco.findMany({ where: { obraId } })
  const contratistaIds = marcos.map((m) => m.contratistaId)
  await db.$transaction([
    db.bitacora.deleteMany({ where: { obraId } }),
    db.aviso.deleteMany({ where: { obraId } }),
    db.correccion.deleteMany({ where: { obraId } }),
    db.caso.deleteMany({ where: { obraId } }),
    db.propuesta.deleteMany({ where: { obraId } }),
    db.hallazgo.deleteMany({ where: { obraId } }),
    db.registroDia.deleteMany({ where: { obraId } }),
    db.fichaDiaria.deleteMany({ where: { contratoMarco: { obraId } } }),
    db.cierreMes.deleteMany({ where: { asignacion: { contratoMarco: { obraId } } } }),
    db.documento.deleteMany({ where: { obraId } }),
    db.carpeta.deleteMany({ where: { obraId } }),
    db.evento.deleteMany({ where: { obraId } }),
    db.asignacion.deleteMany({ where: { contratoMarco: { obraId } } }),
    db.trabajador.deleteMany({ where: { contratistaId: { in: contratistaIds } } }),
    db.contratoMarco.deleteMany({ where: { obraId } }),
    db.obra.delete({ where: { id: obraId } }),
    db.empresa.deleteMany({ where: { id: { in: [mandante.id, ...contratistaIds] } } }),
  ])
}

export async function subir(
  obra: Obra,
  documento: {
    tipo: TipoDocumento
    nombre: string
    texto: string
  },
  asignacionId?: string,
) {
  const { id } = await db.documento.create({
    data: {
      obraId: obra.id,
      // La asistencia es de toda la obra.
      contratoMarcoId: documento.tipo === 'asistencia' ? null : obra.marcoId,
      asignacionId,
      tipo: documento.tipo,
      nombre: documento.nombre,
      mime: 'text/plain',
    },
  })
  await writeFile(path.join(obra.almacen, `${id}.txt`), documento.texto)
  await db.documento.update({ where: { id }, data: { ruta: `${id}.txt` } })
  return id
}

export async function procesar(
  obra: Obra,
  tipo: string,
  datos: object,
  rol: 'contratista' | 'mandante' = 'contratista',
  creadoEn?: Date,
) {
  const fila = await db.evento.create({
    data: {
      // Ya tomado: si hay un proceso de fondo corriendo contra la misma base, no se lo lleva.
      estado: 'en_proceso',
      creadoEn,
      tipo,
      obraId: obra.id,
      porCuentaDeRol: rol,
      porCuentaDeEmpresaId: obra[rol].id,
      datos: { contratoMarcoId: obra.marcoId, ...datos },
    },
  })
  const resultado = await procesarEvento(eventoDesdeFila(fila))
  if (resultado.estado !== 'terminado') throw new Error(resultado.error ?? resultado.estado)
  return resultado
}

export async function subirContratoMarco(obra: Obra) {
  const documentoId = await subir(obra, {
    tipo: 'contrato_marco',
    nombre: 'Contrato marco',
    texto: cargarContratoMarco(),
  })
  await procesar(obra, 'contrato_marco_recibido', { documentoId })
}
