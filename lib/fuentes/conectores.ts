import type { Conectores } from './tipos'

// AQUÍ SE CONECTAN LAS API. Hoy las dos están en null y el análisis usa la copia guardada. Para
// conectar una, se reemplaza su null por un objeto que cumpla el tipo de tipos.ts. No hay que tocar
// nada más: ni la regla ni la pantalla. Qué tiene que devolver cada una: lib/fuentes/README.md.
export const conectores: Conectores = {
  leyes: null,
  sentencias: null,
}
