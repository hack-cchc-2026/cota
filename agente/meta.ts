import { z } from 'zod'
import { justificadas } from '../lib/ausencias'
import { db } from '../lib/db'
import {
  avanceDe,
  claveDeAlternativa,
  claveDeCaso,
  habilAntes,
  metaQueSigue,
  quePasaHoy,
  siNoLlega,
  type Alternativa,
  type AvanceDePersona,
  type Seguimiento,
} from '../lib/metas'
import { cubre, fechaLarga } from '../lib/reglas'
import type { Evento, Evidencia, ResultadoDeEvento } from '../lib/tipos'
import { Prisma } from '../prisma/generated/client'
import { anotar, correrBucle } from './bucle'
import { anotarPasos, avisarDelCaso, guardarCaso } from './casos'
import { abrirContexto, alcanceDe, ErrorDeHerramienta, type Contexto } from './contexto'
import { definir } from './herramientas/definir'
import { sistemaDeCasos } from './sistema-casos'

type Revision = Extract<Evento, { tipo: 'revision_de_meta' }>
type Salida = Pick<ResultadoDeEvento, 'estado' | 'vueltas'>

const META = `# Metas del contratista

El contratista declaró una meta: cuántas personas entran a la obra y qué día. Ya no reaccionas a documentos sueltos: persigues esa meta. El código ya calculó, desde la fecha hacia atrás, qué le falta a cada persona, para cuándo y quién lo entrega; tú no cuentas papeles ni cambias fechas: las explicas y pides lo que falta.

Para cada persona que trae «toca» abre o actualiza su caso con seguir_persona_de_meta:
- titulo: nombre y lo que falta, con la fecha del plazo: «A Elena Vidal le falta corregir el contrato, para el miércoles 23».
- quePasa: lo que falta, cada cosa con su plazo y quién la entrega.
- consecuencia: la cuenta, en concreto: «si el anexo de Elena no está firmado el miércoles 23, el lunes 28 entran 4». Usa el número «siNoLlegaEntran».
- pido: qué le pides al contratista en una frase.
- siNadieResponde: la fecha del plazo más próximo y qué se hará ese día, sin primera persona ni hablarle a nadie: «Recordatorio a Pinturas Soto» o «Aviso al administrador de obra».
- Según «toca»: abrir es el primer aviso; recordar, el plazo es hoy o mañana; atraso, ya pasó un plazo pero aún llega si entrega antes del límite; no_llega, ya no alcanza para la fecha.
- Al trabajador escríbele solo si una de sus cosas la entrega él (por ejemplo, firmar), tuteando y sin contarle problemas entre empresas. Si no, null.
- Si lo único que falta es que la constructora apruebe el ingreso, el caso es para el administrativo de obra: pídele que lo apruebe antes del plazo y dile cuántos entran si no. Al contratista no le pidas nada.
- Si alguien trae ausenteEseDia, dilo en el plan: ese día tiene una ausencia justificada y no hay que contar con esa persona. No digas de qué se trata.
- loQueHice: solo lo que hiciste en esta revisión (revisé, pedí, avisé). No digas que propusiste, aprobaste o enviaste algo que no hiciste con tus herramientas.
Un cupo «sin datos» es una persona que el contratista todavía no carga: pídele sus datos, su contrato y sus papeles.

Si la meta ya no se cumple completa, propón una de las alternativas que trae el pedido con proponer_alternativa, la que mejor sirva a la obra: entrar con menos en la fecha, mover la fecha o reemplazar a alguien por una persona que ya está aprobada. Dilo antes de la fecha y con la cuenta: «el lunes entran 4 de 5». La decisión es del contratista.

Al final, siempre, escribe el plan con escribir_plan: para quien lo lee de una vez, primero la cuenta («3 de 5 listos para el lunes 28»), después lo que falta ordenado por fecha, con quién lo entrega, y al final qué vas a hacer tú y cuándo. Frases cortas, sin listas largas.`

const enPalabras = (fecha: string) => fechaLarga(fecha)

function alternativaEnPalabras(a: Alternativa, fecha: string): string {
  if (a.tipo === 'entrar_con_menos') return `Mantener el ${enPalabras(fecha)} y que entren ${a.cantidad}`
  if (a.tipo === 'mover_fecha') return `Mover la entrada al ${enPalabras(a.fecha)}, cuando pueden estar todos`
  return `Reemplazar a ${a.en} por ${a.nombre}, que ya tiene su ingreso aprobado`
}

/**
 * Revisa una meta del contratista: cuánto falta, persona por persona, y persigue cada cosa con
 * un caso. El conteo y los plazos son del código; el modelo explica y propone.
 */
export async function perseguirMeta(evento: Revision): Promise<Salida> {
  const contexto = await abrirContexto(evento, evento.contratoMarcoId)
  const meta = await db.meta.findFirst({ where: { id: evento.metaId, contratoMarcoId: contexto.marco.id } })
  if (!meta || meta.estado !== 'activa') return { estado: 'terminado', vueltas: 0 }

  const hoy = evento.fecha
  const fecha = meta.fecha.toISOString().slice(0, 10)
  const completo = await avanceDe(alcanceDe(evento), { ...meta, fecha }, hoy)
  // Quien tiene ese día justificado no viene: ni reemplaza a nadie ni se cuenta con esa persona.
  const ausentes = new Set(
    (await justificadas({ asignacion: { contratoMarcoId: contexto.marco.id } })).filter((a) => cubre(a, fecha)).map((a) => a.asignacionId),
  )
  const avance = { ...completo, alternativas: completo.alternativas.filter((a) => a.tipo !== 'reemplazar' || !ausentes.has(a.asignacionId)) }
  // Gente que el contratista cargó después de declarar la meta: ocupa los cupos sin datos.
  if (avance.nuevas.length > 0) {
    await db.meta.update({ where: { id: meta.id }, data: { asignaciones: [...meta.asignaciones, ...avance.nuevas] } })
  }

  const prefijo = `meta:${meta.id}:`
  const casos = await db.caso.findMany({ where: { clave: { startsWith: prefijo } } })
  const porClave = new Map(casos.map((c) => [c.clave, c]))
  const conClave = avance.personas.map((persona, i) => ({ persona, clave: claveDeCaso(meta.id, persona, i) }))
  const anterior = (meta.seguimiento ?? {}) as Seguimiento

  // Si la persona también está en una meta más próxima, su caso lo lleva esa: aquí solo se cuenta.
  const activas = await db.meta.findMany({
    where: { contratoMarcoId: meta.contratoMarcoId, estado: 'activa' },
    select: { id: true, fecha: true, creadoEn: true, asignaciones: true },
  })
  const quienSigue = metaQueSigue(activas.map((m) => ({ ...m, fecha: m.fecha.toISOString().slice(0, 10) })))
  const enOtra = (persona: AvanceDePersona) => {
    const otra = persona.asignacionId ? quienSigue.get(persona.asignacionId) : undefined
    return otra && otra !== meta.id ? activas.find((m) => m.id === otra) : undefined
  }

  // Lo que ya no falta se cierra sin molestar a nadie, y queda escrito por qué.
  const vigentes = new Set(
    conClave.filter(({ persona }) => persona.estado !== 'lista' && !enOtra(persona)).map(({ clave }) => clave),
  )
  if (avance.estado === 'no_alcanza') vigentes.add(claveDeAlternativa(meta.id))
  const terminada = avance.estado === 'cumplida' || avance.estado === 'vencida'
  for (const caso of casos) {
    if (caso.estado === 'cerrado' || (!terminada && vigentes.has(caso.clave))) continue
    const persona = conClave.find(({ clave }) => clave === caso.clave)?.persona
    const otra = persona && enOtra(persona)
    const texto =
      otra && persona.estado !== 'lista' && !terminada
        ? `Lo de ${persona.nombre} lo sigo en el caso de la meta del ${enPalabras(otra.fecha.toISOString().slice(0, 10))}. Cierro este para no repetirlo.`
        : persona?.estado === 'lista'
        ? `${persona.nombre} ya puede entrar el ${enPalabras(fecha)}. Cierro el caso.`
        : avance.estado === 'vencida'
          ? `Llegó el ${enPalabras(fecha)}: entraron ${avance.listas} de ${avance.cantidad}. Cierro el caso.`
          : 'Ya no hace falta para la meta. Cierro el caso.'
    await cerrar(contexto, caso.id, texto)
  }

  if (terminada) {
    const plan =
      avance.estado === 'cumplida'
        ? `Meta cumplida: las ${avance.cantidad} personas pueden entrar el ${enPalabras(fecha)}.`
        : `Llegó el ${enPalabras(fecha)} y entraron ${avance.listas} de ${avance.cantidad}.`
    await db.meta.update({
      where: { id: meta.id },
      data: { estado: avance.estado === 'cumplida' ? 'cumplida' : 'incompleta', plan, revisadaEn: new Date() },
    })
    await anotar(contexto, 'revisar_meta', { metaId: meta.id, hoy }, { estado: avance.estado, listas: avance.listas })
    return { estado: 'terminado', vueltas: 0 }
  }

  const porSeguir = conClave.flatMap(({ persona, clave }) => {
    if (enOtra(persona)) return []
    const antes = anterior[clave]
    const caso = porClave.get(clave)
    const toca = quePasaHoy(persona, hoy, {
      tieneCaso: !!caso && caso.estado !== 'cerrado',
      estado: antes?.estado ?? null,
      avisadoPara: antes?.avisadoPara ?? null,
    })
    return toca === 'nada' ? [] : [{ persona, clave, toca }]
  })
  const altCaso = porClave.get(claveDeAlternativa(meta.id))
  const pedirAlternativa =
    avance.estado === 'no_alcanza' && (!altCaso || altCaso.estado === 'cerrado' || meta.alternativa === null)

  const seguimiento: Seguimiento = Object.fromEntries(
    conClave.map(({ persona, clave }) => {
      const sigue = porSeguir.find((p) => p.clave === clave)
      return [clave, { estado: persona.estado, avisadoPara: sigue ? persona.proximoPlazo : (anterior[clave]?.avisadoPara ?? null) }]
    }),
  )
  await anotar(contexto, 'revisar_meta', { metaId: meta.id, hoy }, {
    estado: avance.estado,
    listas: avance.listas,
    posibles: avance.posibles,
    seguir: porSeguir.map(({ clave, toca }) => ({ clave, toca })),
  })

  if (porSeguir.length === 0 && !pedirAlternativa && meta.plan) {
    await db.meta.update({ where: { id: meta.id }, data: { seguimiento, revisadaEn: new Date() } })
    return { estado: 'terminado', vueltas: 0 }
  }

  const hechos = { seguidos: new Set<string>(), alternativa: false, plan: false }
  const claves = new Map(porSeguir.map((p) => [p.clave, p]))

  const seguirPersona = definir({
    nombre: 'seguir_persona_de_meta',
    descripcion:
      'Abre o actualiza el caso de una persona de la meta a la que le falta algo, con lo que falta, la consecuencia para la cuenta de la meta y un texto para cada rol. Avisa al contratista (y al trabajador si le escribes).',
    entrada: z.object({
      clave: z.string().describe('La clave de la persona, tal como viene en el pedido'),
      titulo: z.string(),
      quePasa: z.string(),
      consecuencia: z.string().describe('Cuántos entran si esto no llega a tiempo'),
      pido: z.string().describe('Lo que pides, en infinitivo y en una frase: «Subir el anexo de Rosa antes del miércoles 23»'),
      siNadieResponde: z.object({
        fechaLimite: z.iso.date(),
        siguientePaso: z.string().describe('Qué se hará ese día, sin primera persona: «Recordatorio a Pinturas Soto»'),
      }),
      textos: z.object({
        administrativo: z.string(),
        contratista: z.string(),
        trabajador: z.string().nullable().describe('Solo si él tiene que hacer algo, tuteando. Si no, null'),
      }),
      loQueHice: z.array(z.string()).describe('En primera persona y en pasado'),
    }),
    async ejecutar(entrada, ctx) {
      const pedida = claves.get(entrada.clave)
      if (!pedida) throw new ErrorDeHerramienta(`No hay que seguir a nadie con la clave ${entrada.clave}.`)
      if (entrada.siNadieResponde.fechaLimite < hoy) throw new ErrorDeHerramienta('La fecha límite no puede ser anterior a hoy.')
      const { persona } = pedida
      if (!persona.pendientes.some((p) => p.entrega === 'trabajador')) entrada.textos.trabajador = null
      // Si lo único que falta es la aprobación de la constructora, al contratista no se le pide nada.
      const delContratista = persona.pendientes.some((p) => p.entrega === 'contratista' || p.entrega === 'trabajador')
      const caso = await guardarCaso(ctx, {
        clave: entrada.clave,
        tipo: 'meta_pendiente',
        asignacionId: persona.asignacionId,
        titulo: entrada.titulo,
        quePasa: entrada.quePasa,
        consecuencia: entrada.consecuencia,
        propuesta: delContratista
          ? { accion: 'pedir_documento', resumen: entrada.pido, decide: 'contratista', documentoId: null }
          : null,
        siNadieResponde: entrada.siNadieResponde,
        textos: entrada.textos,
        evidencias: evidenciasDe(persona),
        criterioAplicado: null,
        pasos: [],
      })
      // guardarCaso no borra una propuesta anterior: si ya no se le pide nada al contratista, se quita aquí.
      if (!delContratista && caso.propuesta !== null) {
        await db.caso.update({ where: { id: caso.id }, data: { propuesta: Prisma.DbNull } })
      }
      const avisados = delContratista
        ? await avisarDelCaso(ctx, caso, entrada.textos, ['contratista', 'trabajador'])
        : await avisarALaConstructora(ctx, caso, entrada.textos.administrativo)
      await anotarPasos(ctx, caso.id, [
        ...entrada.loQueHice,
        ...(avisados.length > 0 ? [`Le avisé a ${avisados.join(' y a ')}.`] : []),
      ])
      hechos.seguidos.add(entrada.clave)
      return { casoId: caso.id, estado: caso.estado }
    },
  })

  const proponerAlternativa = definir({
    nombre: 'proponer_alternativa',
    descripcion:
      'Abre el caso de la meta que ya no se cumple completa, con la alternativa que propones (una de las del pedido, por su número). La decide el contratista.',
    entrada: z.object({
      opcion: z.int().describe('El número de la alternativa en el pedido'),
      titulo: z.string(),
      quePasa: z.string(),
      consecuencia: z.string(),
      resumen: z.string().describe('Lo que propones, en una frase'),
      textos: z.object({ administrativo: z.string(), contratista: z.string() }),
      loQueHice: z.array(z.string()),
    }),
    async ejecutar(entrada, ctx) {
      if (!pedirAlternativa) throw new ErrorDeHerramienta('La meta todavía se puede cumplir completa.')
      const elegida = avance.alternativas[entrada.opcion]
      if (!elegida) throw new ErrorDeHerramienta(`Elige una alternativa entre 0 y ${avance.alternativas.length - 1}.`)
      const caso = await guardarCaso(ctx, {
        clave: claveDeAlternativa(meta.id),
        tipo: 'meta_en_riesgo',
        asignacionId: null,
        titulo: entrada.titulo,
        quePasa: entrada.quePasa,
        consecuencia: entrada.consecuencia,
        propuesta: { accion: 'resolver_antes', resumen: entrada.resumen, decide: 'contratista', documentoId: null },
        siNadieResponde: { fechaLimite: habilAntes(fecha, 1) > hoy ? habilAntes(fecha, 1) : hoy, siguientePaso: 'Aviso al administrador de obra' },
        textos: { ...entrada.textos, trabajador: null },
        evidencias: avance.personas
          .filter((p) => p.estado === 'no_llega')
          .flatMap(evidenciasDe),
        criterioAplicado: null,
        pasos: [],
      })
      const avisados = await avisarDelCaso(ctx, caso, { ...entrada.textos, trabajador: null }, ['contratista'])
      await anotarPasos(ctx, caso.id, [...entrada.loQueHice, ...(avisados.length > 0 ? [`Le avisé a ${avisados[0]}.`] : [])])
      await db.meta.update({ where: { id: meta.id }, data: { alternativa: entrada.resumen, alternativaPropuesta: elegida } })
      hechos.alternativa = true
      return { casoId: caso.id }
    },
  })

  const escribirPlan = definir({
    nombre: 'escribir_plan',
    descripcion: 'Guarda el plan de la meta, el que lee el contratista en su pantalla. Va al final, siempre.',
    entrada: z.object({ plan: z.string() }),
    async ejecutar({ plan }) {
      await db.meta.update({ where: { id: meta.id }, data: { plan } })
      hechos.plan = true
      return { guardado: true }
    },
  })

  const persona = (p: AvanceDePersona) => ({
    nombre: p.nombre,
    estado: p.estado,
    loQueFalta: p.pendientes.map((x) => ({
      que: x.que,
      entrega: x.entrega,
      para: enPalabras(x.plazo),
      paraFecha: x.plazo,
      ultimoDiaParaLlegar: enPalabras(x.limite),
    })),
  })
  const salida = await correrBucle({
    contexto,
    herramientas: [seguirPersona, proponerAlternativa, escribirPlan],
    sistema: `${sistemaDeCasos()}\n\n${META}`,
    pedido: JSON.stringify({
      evento: 'Revisión de una meta del contratista',
      hoy,
      hoyEnPalabras: enPalabras(hoy),
      obra: contexto.marco.obra.nombre,
      contratista: contexto.marco.contratista.razonSocial,
      meta: {
        entran: meta.cantidad,
        faena: meta.faena,
        el: enPalabras(fecha),
        fecha,
        listas: avance.listas,
        puedenLlegar: avance.posibles,
        sinDatos: avance.sinDatos,
        estado: avance.estado,
        planAnterior: meta.plan,
      },
      personas: conClave.map(({ persona: p, clave }) => ({
        clave,
        ...persona(p),
        ausenteEseDia: p.asignacionId !== null && ausentes.has(p.asignacionId),
        toca: claves.get(clave)?.toca ?? null,
        siNoLlegaEntran: siNoLlega(avance, p),
      })),
      alternativas: pedirAlternativa
        ? avance.alternativas.map((a, numero) => ({ numero, alternativa: alternativaEnPalabras(a, fecha) }))
        : null,
    }),
    loQueFalta: () => {
      const faltan = porSeguir.filter((p) => !hechos.seguidos.has(p.clave)).map((p) => p.clave)
      if (faltan.length > 0) return `Falta el caso de: ${faltan.join(', ')}.`
      if (pedirAlternativa && !hechos.alternativa) return 'Falta proponer una alternativa con proponer_alternativa.'
      return hechos.plan ? null : 'Falta escribir el plan con escribir_plan.'
    },
  })
  await db.meta.update({
    where: { id: meta.id },
    data: { revisadaEn: new Date(), seguimiento: seguimiento as Prisma.InputJsonValue },
  })
  return salida
}

function evidenciasDe(persona: AvanceDePersona): Evidencia[] {
  return persona.pendientes.map((p) => ({
    clase: 'ausencia' as const,
    documentoId: null,
    falta: `${persona.nombre}: ${p.que} (para el ${p.plazo})`,
  }))
}

async function avisarALaConstructora(
  contexto: Contexto,
  caso: { id: string; titulo: string; asignacionId: string | null },
  texto: string,
) {
  const { evento, marco } = contexto
  const clave = `caso:${caso.id}:${evento.id}:mandante`
  await db.aviso.upsert({
    where: { clave },
    update: {},
    create: {
      clave,
      tipo: 'aviso',
      obraId: marco.obraId,
      contratoMarcoId: marco.id,
      asignacionId: caso.asignacionId,
      eventoId: evento.id,
      paraEmpresaId: marco.obra.mandanteId,
      asunto: caso.titulo,
      texto,
    },
  })
  return [marco.obra.mandante.razonSocial]
}

async function cerrar(contexto: Contexto, casoId: string, texto: string) {
  await db.caso.update({
    where: { id: casoId },
    data: { estado: 'cerrado', cerradoEn: new Date(), cierre: texto, plazo: null, siguientePaso: null },
  })
  await db.pasoCaso.upsert({
    where: { clave: `cierre:${casoId}` },
    update: {},
    create: { casoId, texto, clave: `cierre:${casoId}`, eventoId: contexto.evento.id },
  })
}
