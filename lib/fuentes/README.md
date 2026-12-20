# Fuentes legales del análisis de retención

La pantalla `/riesgo` dice si se puede retener y muestra la ley y las sentencias que sostienen cada
criterio. Hoy usa una copia guardada, leída completa y con su fecha. Esta carpeta deja listo el
lugar para conectar las API y comparar esa copia con lo de hoy.

| Archivo | Qué hace |
|---|---|
| `conectores.ts` | **Lo único que se edita para conectar.** Hoy las dos API están en `null` |
| `tipos.ts` | Qué recibe y qué devuelve cada conector |
| `revisar.ts` | Compara, busca sentencias nuevas y aguanta que una API no responda |
| `index.ts` | Lee la copia guardada y recuerda la revisión por seis horas |
| `contenido/legal/fuentes-de-retencion.json` | La copia guardada, por criterio |

## Conectar la ley (LeyChile)

`leyes.leer({ idNorma, articulo })` devuelve **el texto completo del artículo vigente hoy**. El
código revisa si la cita guardada sigue ahí: si no, la pantalla avisa que el texto cambió.

## Conectar las sentencias

`sentencias.buscar({ texto, desde, limite })` devuelve las dictadas después de `desde`, cada una con
`rol`, `tribunal`, `fecha` (AAAA-MM-DD), `resumen` (hasta 600 letras) y `enlace` (https).

- **Sin nombres de las partes**, tampoco en el resumen.
- La que no cumpla el formato se descarta y la que ya está guardada no se repite.

```ts
export const conectores: Conectores = {
  leyes: { leer: async ({ idNorma, articulo }) => { /* fetch a la API */ } },
  sentencias: null,
}
```

## Reglas

1. **La clave va en una variable de entorno**, nunca en el código. El repo es público.
2. **Solo en el servidor.** Nada de esta carpeta se importa desde un componente de navegador, salvo
   los tipos.
3. **Lo que encuentra una API no cambia el resultado.** Se muestra como "nueva, sin revisar". Pasa a
   la copia guardada cuando el abogado la lee.
4. Si una API falla o tarda más de cuatro segundos, queda la copia guardada y la pantalla lo dice.

Se prueba con `lib/fuentes.test.ts`, que usa conectores inventados.
