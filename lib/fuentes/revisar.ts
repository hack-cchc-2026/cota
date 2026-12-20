import {
  SentenciaEncontrada,
  type Conectores,
  type EstadoDeRevision,
  type Fuente,
  type Fuentes,
  type FuenteRevisada,
  type RevisionDeFuentes,
  type SentenciaNueva,
} from './tipos'

const ESPERA_MS = 4_000
const SENTENCIAS_POR_CONSULTA = 3

/** Solo letras y números: LeyChile mete «NOTA:» y saltos de línea en medio de las frases. */
const limpiar = (texto: string) =>
  texto
    .replace(/NOTA:/g, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9]/g, '')

/** Si la cita guardada sigue en el texto de hoy. Los cortes «[...]» de la cita se comparan por partes. */
export function sigueIgual(cita: string, textoDeHoy: string): boolean {
  const hoy = limpiar(textoDeHoy)
  return cita.split('[...]').every((parte) => hoy.includes(limpiar(parte)))
}

/** «Corte Suprema, rol 53.995-2024» y «53995-2024» son el mismo rol. */
const elRol = (texto: string) => (texto.split('rol ').at(-1) ?? '').replace(/[^\d-]/g, '')

async function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined
  const limite = new Promise<never>((_, fallar) => {
    reloj = setTimeout(() => fallar(new Error('La fuente no respondió a tiempo.')), ms)
  })
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj))
}

/**
 * Compara las fuentes guardadas con lo de hoy. Nunca falla: si una API no está conectada o no
 * responde, queda la copia guardada y se dice. Lo que encuentra se muestra, no decide.
 */
export async function revisarFuentes(
  { fuentes, consultas }: Fuentes,
  { leyes, sentencias }: Conectores,
  esperaMs: number = ESPERA_MS,
): Promise<RevisionDeFuentes> {
  let estadoDeLeyes: EstadoDeRevision = leyes ? 'al_dia' : 'sin_conectar'
  let estadoDeSentencias: EstadoDeRevision = sentencias ? 'al_dia' : 'sin_conectar'

  const revisarNorma = async (fuente: Fuente): Promise<FuenteRevisada> => {
    if (!leyes || !fuente.leychile || !fuente.cita) return { ...fuente, revision: 'guardada' }
    try {
      const texto = await conLimite(Promise.resolve(leyes.leer(fuente.leychile)), esperaMs)
      return { ...fuente, revision: sigueIgual(fuente.cita, texto) ? 'al_dia' : 'cambio' }
    } catch {
      estadoDeLeyes = 'sin_respuesta'
      return { ...fuente, revision: 'guardada' }
    }
  }

  const conocidas = fuentes.filter(({ clase }) => clase === 'sentencia')
  const desde = conocidas.reduce((ultima, { fecha }) => (fecha && fecha > ultima ? fecha : ultima), '2026-01-01')
  const buscarNuevas = async ({ criterio, texto }: Fuentes['consultas'][number]): Promise<SentenciaNueva[]> => {
    if (!sentencias) return []
    try {
      const encontradas = await conLimite(
        Promise.resolve(sentencias.buscar({ texto, desde, limite: SENTENCIAS_POR_CONSULTA })),
        esperaMs,
      )
      // Lo que viene de afuera se valida: una que no trae lo necesario se descarta, no bota el análisis.
      return encontradas.flatMap((encontrada) => {
        const { data } = SentenciaEncontrada.safeParse(encontrada)
        if (!data || conocidas.some(({ nombre }) => elRol(nombre) === elRol(data.rol))) return []
        return [{ ...data, criterio }]
      })
    } catch {
      estadoDeSentencias = 'sin_respuesta'
      return []
    }
  }

  const [revisadas, nuevas] = await Promise.all([
    Promise.all(fuentes.map(revisarNorma)),
    Promise.all(consultas.map(buscarNuevas)),
  ])
  return { fuentes: revisadas, nuevas: nuevas.flat(), leyes: estadoDeLeyes, sentencias: estadoDeSentencias }
}
