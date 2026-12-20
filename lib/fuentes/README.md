# Fuentes legales del análisis de retención

La pantalla `/riesgo` dice si se puede retener, cuánto se arriesga y qué han dicho los tribunales.
Las dos API ya están escritas: **solo falta la clave**. Sin clave, usa una copia guardada.

## Conectar

Se agrega la clave al `.env` local o a las variables del despliegue, y se reinicia la app:

| Variable | API | Qué agrega |
|---|---|---|
| `CROMA_API_KEY` | Sentencias del Poder Judicial | Busca juicios parecidos **al caso que se está mirando** y lee quién pagó las costas y por qué |
| `LEYCHILE_API_KEY` | LeyChile | Compara la ley del análisis **y de los montos** con la vigente. Si cambió, avisa al lado de la cifra |

Los dos clientes siguen la documentación de cada API y se probaron con respuestas inventadas. **Falta
probarlos con una clave real.** Para usar otra API se cambia `conectores.ts` por un objeto que cumpla
los tipos de `tipos.ts`; la pantalla no se toca.

| Archivo | Qué hace |
|---|---|
| `conectores.ts` | Lee las claves y conecta |
| `poder-judicial.ts` | Busca y lee sentencias |
| `leychile.ts` | Trae la norma vigente y saca el artículo |
| `costas.ts` | Arma la búsqueda del caso y lee las costas de un fallo, con código y sin modelo |
| `revisar.ts` | Compara la copia guardada con lo de hoy y aguanta que una API no responda |
| `index.ts` | Lee la copia guardada y recuerda lo buscado: la ley seis horas, los casos un día |
| `contenido/legal/fuentes-de-retencion.json` | Normas, sentencias y casos ya leídos |

## Qué se busca en cada caso

Sale del tipo de problema: "subcontratación", más "cotizaciones" o "remuneraciones" según lo que se
deba, más "información" si falta el certificado, más "costas". Busca en los juzgados laborales, en los
últimos tres años, y lee hasta cinco fallos. Cada búsqueda cuesta hasta seis créditos.

## Reglas

1. **La clave va en una variable de entorno**, nunca en el código. El repo es público.
   A la API no se le manda ningún dato de la obra ni de personas: solo el tipo de problema.
2. **Solo en el servidor.** Nada de esta carpeta se importa desde un componente de navegador, salvo
   los tipos.
3. **Lo que encuentra una API no cambia el resultado ni el monto.** Se muestra como "sin revisar". Pasa a
   la copia guardada cuando el abogado la lee.
4. Si una API falla o tarda demasiado, queda la copia guardada y la pantalla lo dice.
5. **Sin nombres de las partes.** La carátula no se usa, y las palabras del fallo solo se muestran si el
   Poder Judicial ya lo anonimizó.

Se prueba con `lib/fuentes.test.ts`, que usa conectores inventados.
