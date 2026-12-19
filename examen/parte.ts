import { db } from '../lib/db'
import { sumarDias } from '../lib/reglas'
import type { FichaTrabajador } from '../lib/tipos'
import { asignar } from './asistencia'
import { borrarObra, montarObra, procesar, subirContratoMarco, type Obra } from './obra'

// El parte de la mañana. Caso estrella de la demo: a tres pintores de Pinturas Soto se les vence
// el contrato en 5 días y la faena sigue hasta abril de 2027. El agente tiene que dejar los tres
// anexos redactados, pedir que se aprueben y entregar un plan corto al administrador.

type Nota = (linea: string, bien?: boolean) => void

const HOY = '2026-12-19'

const PINTORES = [
  { nombre: 'Rosa Elena Muñoz Tapia', rut: '15.234.567-4', inicio: '2026-11-02' },
  { nombre: 'Jorge Andrés Fuentes Vera', rut: '16.345.678-2', inicio: '2026-11-02' },
  { nombre: 'Carlos Ignacio Pérez Lagos', rut: '17.456.789-0', inicio: '2026-11-09' },
]

/** El contrato ya leído: el examen mide el parte, no la lectura. */
function contratoLeido(nombre: string, rut: string, inicio: string, termino: string): FichaTrabajador {
  const dato = (campo: FichaTrabajador['datos'][number]['campo'], valor: string, texto: string) => ({
    campo,
    valor,
    pagina: 1,
    texto,
  })
  return {
    tipo: 'contrato_trabajo',
    titulo: 'Contrato de trabajo a plazo fijo',
    datos: [
      dato('empleador_nombre', 'Pinturas Soto Limitada', 'PINTURAS SOTO LIMITADA'),
      dato('empleador_rut', '76.543.210-3', 'RUT 76.543.210-3'),
      dato('trabajador_nombre', nombre, nombre.toUpperCase()),
      dato('trabajador_rut', rut, `RUT ${rut}`),
      dato('funcion', 'pintor', 'se desempeñará como pintor'),
      dato('lugar', 'Edificio Torre B', 'en la obra Edificio Torre B'),
      dato('fecha_inicio', inicio, `a contar del ${inicio}`),
      dato('fecha_termino', termino, `hasta el ${termino}`),
      dato('plazo', 'plazo fijo', 'El presente contrato es a plazo fijo'),
      dato('remuneracion', '650000', 'sueldo base mensual de $650.000'),
      dato('jornada', '44 horas semanales', 'jornada de 44 horas semanales'),
    ],
    firmas: [
      { quien: 'trabajador', presente: true, pagina: 2 },
      { quien: 'empleador', presente: true, pagina: 2 },
    ],
    ilegibles: [],
    cumpleEdadMinima: true,
  }
}

async function cargarPintores(obra: Obra, termino: string) {
  const ids: string[] = []
  for (const p of PINTORES) {
    const { id } = await asignar(obra.marcoId, obra.contratista.id, { nombre: p.nombre, rut: p.rut }, true)
    await db.documento.create({
      data: {
        obraId: obra.id,
        contratoMarcoId: obra.marcoId,
        asignacionId: id,
        tipo: 'contrato_trabajo',
        nombre: `Contrato de ${p.nombre}`,
        texto: 'Contrato de trabajo (examen)',
        lectura: contratoLeido(p.nombre, p.rut, p.inicio, termino),
        leidoEn: new Date(),
      },
    })
    ids.push(id)
  }
  return ids
}

const SITUACIONES: { nombre: string; correr: (obra: Obra, nota: Nota) => Promise<void> }[] = [
  {
    nombre: 'tres contratos vencen en 5 días y la faena sigue: tres anexos y un plan',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const vence = sumarDias(HOY, 5)
      const ids = await cargarPintores(obra, vence)
      const evento = { fecha: HOY }
      await procesar(obra, 'parte_de_la_manana', evento, 'mandante')

      const casos = await db.caso.findMany({
        where: { obraId: obra.id },
        include: { pasos: true, decision: { include: { documento: true } } },
      })
      nota(`abrió ${casos.length} casos`, casos.length === 3)
      for (const caso of casos) {
        nota(`· ${caso.titulo} [${caso.estado}]`, caso.estado === 'esperando_aprobacion')
        nota('  es de prórroga', caso.tipo === 'contrato_por_vencer')
        const anexo = caso.decision?.documento
        nota('  propuesta de envío a firma con su anexo', caso.decision?.tipo === 'envio_a_firma' && !!anexo)
        nota('  el anexo dice la nueva fecha', /2027|abril/i.test(anexo?.texto ?? ''))
        nota('  el anexo no tiene espacios para llenar', !/_{3,}|\[[^\]]*\]/.test(anexo?.texto ?? ''))
        nota('  hay fecha límite antes del vencimiento', !!caso.plazo && caso.plazo.toISOString().slice(0, 10) < vence)
        nota('  le habla al trabajador de tú', /\b(tu|te|tienes)\b/i.test(caso.textoTrabajador ?? ''))
        nota('  dejó pasos en primera persona', caso.pasos.length > 0)
        nota(`    trabajador: ${caso.textoTrabajador}`)
      }
      const avisos = await db.aviso.findMany({ where: { obraId: obra.id } })
      const parte = avisos.find((a) => a.asunto.startsWith('Parte de la mañana'))
      nota('dejó el parte al administrador', parte?.paraEmpresaId === obra.mandante.id)
      nota(`  ${parte?.texto.replaceAll('\n', '\n      ')}`)
      nota('le avisó a cada trabajador', ids.every((id) => avisos.some((a) => a.asignacionId === id && a.paraTrabajadorId)))

      // Otra mañana: los mismos casos se actualizan, no se duplican.
      await procesar(obra, 'parte_de_la_manana', { fecha: sumarDias(HOY, 1) }, 'mandante')
      nota('al día siguiente no duplica casos', (await db.caso.count({ where: { obraId: obra.id } })) === 3)
      nota(
        'ni propuestas pendientes',
        (await db.propuesta.count({ where: { obraId: obra.id, estado: 'pendiente' } })) === 3,
      )
    },
  },
  {
    nombre: 'el contrato vence con la faena: carta de aviso de término',
    async correr(obra, nota) {
      await subirContratoMarco(obra)
      const [id] = await cargarPintores(obra, '2027-04-30')
      await procesar(obra, 'parte_de_la_manana', { fecha: '2027-04-25' }, 'mandante')
      const casos = await db.caso.findMany({ where: { asignacionId: id }, include: { decision: { include: { documento: true } } } })
      nota(`abrió ${casos.map((c) => c.tipo)}`, casos.some((c) => c.tipo === 'termino_de_contrato'))
      nota('con la carta redactada', !!casos[0]?.decision?.documento?.texto)
    },
  },
]

export async function correrParte(almacen: string): Promise<boolean> {
  let todo = true
  for (const situacion of SITUACIONES) {
    const obra = await montarObra(almacen)
    const lineas: string[] = []
    const nota: Nota = (linea, bien) => {
      if (bien === false) todo = false
      lineas.push(`${bien === undefined ? '   ' : bien ? ' ✓ ' : ' ✗ '}${linea}`)
    }
    try {
      await situacion.correr(obra, nota)
    } catch (error) {
      todo = false
      lineas.push(` ✗ falló: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      await borrarObra(obra)
    }
    console.log(`\n${situacion.nombre}\n${lineas.join('\n')}`)
  }
  return todo
}
