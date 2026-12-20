import { z } from 'zod'
import { db } from '../../lib/db'
import { copiaUnTrozo, ordenarBorrador } from '../../lib/reglas'
import { AccionPropuesta } from '../../lib/tipos'
import { actuarPorPermiso } from '../autonomia'
import { anotarPasos, avisarDelCaso, casoCerrado, guardarCaso, proponerDelCaso, quienResponde } from '../casos'
import { ErrorDeHerramienta, type Contexto } from '../contexto'
import { soloLoNecesario } from '../datos-personales'
import { situacionesDe, type SituacionDelCaso } from '../situaciones'
import { motivosDeUnLado } from './consultar'
import { definir } from './definir'

function situacion(contexto: Contexto, clave: string): SituacionDelCaso {
  const s = situacionesDe(contexto).situaciones.get(clave)
  if (!s) throw new ErrorDeHerramienta(`No hay una situación con la clave ${clave}.`)
  return s
}

const ESPACIO = /_{3,}|\[[^\]]*\]|\.{5,}/

export const redactarBorrador = definir({
  nombre: 'redactar_borrador',
  descripcion:
    'Guarda el documento que resuelve una situación, completo y listo para firmar: el anexo de prórroga o la carta de aviso de término. Usa los datos de la situación; no dejes espacios en blanco. Es un borrador: no se envía ni se firma solo.',
  entrada: z.object({
    clave: z.string().describe('La clave de la situación'),
    nombre: z.string().describe('Título del documento, por ejemplo «Anexo de prórroga de contrato»'),
    texto: z.string(),
  }),
  async ejecutar({ clave, nombre, texto: escrito }, contexto) {
    const texto = ordenarBorrador(escrito)
    const s = situacion(contexto, clave)
    const tipo = s.borrador
    if (!tipo) throw new ErrorDeHerramienta('Esta situación no se resuelve con un documento.')
    if (ESPACIO.test(texto)) {
      throw new ErrorDeHerramienta(
        'El texto tiene espacios para llenar. Completa con los datos de la situación o deja fuera la frase.',
      )
    }
    const estado = situacionesDe(contexto)
    const anterior = estado.borradores.get(clave)
    // Un segundo intento en la misma ejecución reemplaza al primero.
    if (anterior) await db.documento.deleteMany({ where: { id: anterior, enviadoAFirmaEn: null } })
    const { id } = await db.documento.create({
      data: {
        obraId: contexto.marco.obraId,
        contratoMarcoId: contexto.marco.id,
        asignacionId: s.asignacionId,
        tipo: tipo === 'anexo' ? 'anexo' : 'otro',
        origen: 'redactado',
        nombre,
        texto,
      },
    })
    estado.borradores.set(clave, id)
    return { documentoId: id }
  },
})

export const abrirCaso = definir({
  nombre: 'abrir_caso',
  descripcion:
    'Abre o actualiza el caso de una situación: qué pasa, qué consecuencia tiene, qué propones y qué harás si nadie responde, con un texto para cada rol. Avisa solo al contratista y al trabajador con su texto. Si la propuesta lleva documento, redáctalo antes.',
  entrada: z.object({
    clave: z.string().describe('La clave de la situación'),
    titulo: z.string().describe('Una línea para la lista, con el nombre y la fecha'),
    quePasa: z.string(),
    consecuencia: z.string().describe('Qué pasa si no se hace nada, en concreto'),
    propuesta: z
      .object({
        accion: AccionPropuesta,
        resumen: z.string().describe('Qué propones, en una frase y sin decir quién lo decide'),
        decide: z.enum(['mandante', 'contratista']),
        documentoId: z.string().nullable(),
      })
      .nullable(),
    siNadieResponde: z
      .object({
        fechaLimite: z.iso.date(),
        siguientePaso: z
          .string()
          .describe('Qué pasa ese día, sin hablarle a nadie: lo leen la constructora y el contratista. «Recordatorio a Pinturas Soto», «Aviso al administrador de obra»'),
      })
      .nullable(),
    textos: z.object({
      administrativo: z.string(),
      contratista: z.string(),
      trabajador: z
        .string()
        .nullable()
        .describe('Tuteando, cercano y sin jerga. null si al trabajador no le corresponde saberlo'),
    }),
    criterioAplicado: z
      .object({
        correccionId: z.string(),
        texto: z
          .string()
          .describe('«Esto antes lo habría observado; lo dejo pasar por el criterio del 19 de diciembre»'),
      })
      .nullable()
      .describe('El criterio de la obra que cambió lo que habrías hecho, o null'),
    loQueHice: z
      .array(z.string())
      .describe('Lo que hiciste en este caso, en primera persona y en pasado: «Redacté el anexo». No cuentes a quién avisaste: eso lo agrega el sistema'),
  }),
  async ejecutar(entrada, contexto) {
    const s = situacion(contexto, entrada.clave)
    const estado = situacionesDe(contexto)
    if (await casoCerrado(entrada.clave)) {
      estado.abiertos.add(entrada.clave)
      return { nota: 'Ese caso ya está cerrado: no se reabre.' }
    }
    const { propuesta } = entrada
    const borrador = estado.borradores.get(entrada.clave)
    if (s.borrador && !borrador) {
      throw new ErrorDeHerramienta('Primero redacta el documento con redactar_borrador.')
    }
    if (!propuesta || !s.acciones.includes(propuesta.accion)) {
      throw new ErrorDeHerramienta(`En esta situación se propone: ${s.acciones.join(' o ')}.`)
    }
    if (propuesta.accion === 'enviar_a_firma' && propuesta.documentoId !== borrador) {
      throw new ErrorDeHerramienta(`Propón enviar a firma el documento ${borrador}.`)
    }
    if (propuesta?.documentoId && propuesta.documentoId !== borrador) {
      throw new ErrorDeHerramienta('El documento no es el que redactaste para esta situación.')
    }
    if (entrada.criterioAplicado) {
      const existe = await db.correccion.count({
        where: { id: entrada.criterioAplicado.correccionId, obraId: contexto.marco.obraId, retiradaEn: null },
      })
      if (!existe) throw new ErrorDeHerramienta('Ese criterio no existe en esta obra o fue retirado.')
    }
    if (entrada.siNadieResponde && entrada.siNadieResponde.fechaLimite < estado.hoy) {
      throw new ErrorDeHerramienta('La fecha límite no puede ser anterior a hoy.')
    }

    await sinMotivosAjenos(contexto, [
      { lee: 'mandante', texto: entrada.textos.administrativo },
      { lee: 'contratista', texto: entrada.textos.contratista },
      // El trabajador no lee el motivo de ningún lado.
      { lee: 'trabajador', texto: entrada.textos.trabajador },
      { lee: 'mandante', texto: entrada.titulo },
      { lee: 'contratista', texto: entrada.titulo },
      { lee: 'mandante', texto: entrada.quePasa },
      { lee: 'contratista', texto: entrada.quePasa },
    ])
    // El título, el hecho, la propuesta y los pasos los leen las dos empresas.
    soloLoNecesario([
      entrada.titulo,
      entrada.quePasa,
      entrada.consecuencia,
      propuesta.resumen,
      entrada.textos.administrativo,
      entrada.criterioAplicado?.texto,
      ...entrada.loQueHice,
    ])
    const para: ('contratista' | 'trabajador')[] = s.alTrabajador
      ? ['contratista', 'trabajador']
      : ['contratista']
    if (!s.alTrabajador) entrada.textos.trabajador = null
    const caso = await guardarCaso(contexto, {
      ...entrada,
      tipo: s.tipo,
      asignacionId: s.asignacionId,
      evidencias: s.evidencias,
      pasos: [],
    })
    if (propuesta?.accion === 'enviar_a_firma') {
      await proponerDelCaso(contexto, caso.id, s.asignacionId, propuesta)
    }
    const avisados = await avisarDelCaso(contexto, caso, entrada.textos, para)
    await anotarPasos(contexto, caso.id, [
      // A quién se avisó lo escribe el código: si el modelo también lo cuenta, el paso sale repetido.
      ...entrada.loQueHice.filter((paso) => avisados.length === 0 || !/\bavis[eé]\b/i.test(paso)),
      ...(avisados.length > 0 ? [`Le avisé a ${avisados.join(' y a ')}.`] : []),
    ])
    estado.abiertos.add(entrada.clave)
    const porPermiso = propuesta ? await actuarPorPermiso(contexto, caso.id, propuesta) : null
    if (porPermiso?.hecho) return { casoId: caso.id, estado: 'cerrado', loQueHiceSolo: porPermiso.texto }
    return { casoId: caso.id, estado: caso.estado }
  },
})

export const darSeguimiento = definir({
  nombre: 'dar_seguimiento',
  descripcion:
    'Da el paso que toca en un caso cuyo plazo venció sin respuesta. El código ya decidió el paso: recordar le escribe al contratista y fija una nueva fecha límite; escalar le escribe al administrador de obra y deja el caso escalado.',
  entrada: z.object({
    clave: z.string(),
    asunto: z.string(),
    texto: z.string().describe('El mensaje completo para quien lo recibe'),
    nuevaFechaLimite: z.iso
      .date()
      .nullable()
      .describe('Solo al recordar: hasta cuándo esperas antes de escalar'),
    loQueHice: z.string().describe('En primera persona, empezando por el verbo: «Le recordé a Pinturas Soto…» o «Escalé el caso a…»'),
  }),
  async ejecutar({ clave, asunto, texto, nuevaFechaLimite, loQueHice }, contexto) {
    const estado = situacionesDe(contexto)
    const seguimiento = estado.seguir.get(clave)
    if (!seguimiento) throw new ErrorDeHerramienta(`No hay un seguimiento pendiente con la clave ${clave}.`)
    const { casoId, paso } = seguimiento
    if (paso === 'recordar' && (!nuevaFechaLimite || nuevaFechaLimite <= estado.hoy)) {
      throw new ErrorDeHerramienta('Al recordar, la nueva fecha límite tiene que ser posterior a hoy.')
    }
    soloLoNecesario([loQueHice, ...(paso === 'escalar' ? [asunto, texto] : [])])
    const { evento, marco } = contexto
    const caso = await db.caso.findUniqueOrThrow({
      where: { id: casoId },
      include: { asignacion: { select: { ingreso: true, veredicto: true } } },
    })
    // Se le recuerda a quien tiene que responder, que puede ser la constructora.
    const recordarA = quienResponde(caso)
    await sinMotivosAjenos(contexto, [{ lee: paso === 'recordar' ? recordarA : 'mandante', texto }])
    const avisoClave = `caso:${casoId}:${evento.id}:${paso}`
    await db.aviso.upsert({
      where: { clave: avisoClave },
      update: {},
      create: {
        clave: avisoClave,
        tipo: paso === 'recordar' ? 'recordatorio' : 'escalamiento',
        obraId: marco.obraId,
        contratoMarcoId: marco.id,
        asignacionId: caso.asignacionId,
        eventoId: evento.id,
        paraEmpresaId: paso === 'recordar' && recordarA === 'contratista' ? marco.contratistaId : marco.obra.mandanteId,
        asunto,
        texto,
      },
    })
    await db.caso.update({
      where: { id: casoId },
      data:
        paso === 'recordar'
          ? { plazo: new Date(`${nuevaFechaLimite}T00:00:00Z`), siguientePaso: 'Aviso al administrador de obra.' }
          : { estado: 'escalado', plazo: null, siguientePaso: null },
    })
    // Un paso por clase: así se sabe si ya se recordó, y un reintento no lo repite.
    await db.pasoCaso.upsert({
      where: { clave: `${paso}:${casoId}` },
      update: {},
      create: { casoId, texto: loQueHice, clave: `${paso}:${casoId}`, eventoId: evento.id },
    })
    estado.seguidos.add(clave)
    return { paso, hecho: true }
  },
})

/**
 * Candado: el motivo de un rechazo lo lee solo quien lo escribió. Si el texto para la otra parte
 * copia un trozo, la herramienta lo rechaza y el modelo tiene que reescribirlo.
 */
async function sinMotivosAjenos(
  contexto: Contexto,
  textos: { lee: 'mandante' | 'contratista' | 'trabajador'; texto: string | null }[],
) {
  const motivos = await motivosDeUnLado(contexto.marco)
  for (const { lee, texto } of textos) {
    if (!texto) continue
    const ajeno = motivos.find((m) => m.lado !== lee && copiaUnTrozo(texto, m.motivo))
    if (ajeno) {
      throw new ErrorDeHerramienta(
        `El texto para ${lee === 'mandante' ? 'la constructora' : lee === 'contratista' ? 'el contratista' : 'el trabajador'} copia el motivo de un rechazo que solo lee ${ajeno.lado === 'mandante' ? 'la constructora' : 'el contratista'}. Reescríbelo sin contarlo.`,
      )
    }
  }
}
