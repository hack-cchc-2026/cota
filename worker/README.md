# worker/

Proceso de fondo: toma los eventos de la cola, corre el agente y revisa cada minuto si venció algún plazo.

**Área dueña:** plataforma.

```bash
pnpm worker
```

## Cómo circula un evento

1. La web guarda lo que alguien subió y deja una fila en la tabla `Evento` con
   `encolar()` de `lib/eventos.ts`. La web nunca llama al modelo.
2. Este proceso toma el evento pendiente más antiguo, lo marca «en proceso» y llama a
   `procesarEvento` de `agente/procesar.ts`. Es lo único que conoce del agente.
3. Según lo que devuelve, el evento queda `terminado`, `tope_de_vueltas` o `fallido`.

- Atiende hasta tres eventos a la vez.
- Si el agente falla, el evento vuelve a la cola y se reintenta más tarde, hasta tres
  veces. Después queda `fallido`, con el error anotado.
- Un evento que lleva media hora «en proceso» es de un proceso que se cayó: vuelve a la cola.
- Con Ctrl+C termina lo que tiene tomado y se detiene.

Necesita `ANTHROPIC_API_KEY` y la misma `ALMACEN_DIR` que la web, porque el agente lee
de ahí los archivos subidos.

## El reloj

Cada minuto le pregunta al agente qué plazos vencieron (`plazosVencidos()` de
`agente/reloj.ts`) y deja un evento por cada uno: las 9:00 sin asistencia o sin ficha, un
contratista que no responde, un papel por vencer, el cierre del mes. Cada plazo lleva una
clave única, así que entra a la cola una sola vez aunque haya dos procesos corriendo.

## Cuando algo falla

- Si la base no responde, el trabajador que estaba tomando o anotando un evento espera diez
  segundos y sigue: no se detiene.
- Un evento que quedó «en proceso» más de 30 minutos vuelve a la cola; si ya gastó sus tres
  intentos, queda fallido.
- El final de un evento lo anota solo quien todavía lo tiene tomado.
- En el despliegue corre un solo proceso, así que al arrancar (`worker/produccion.ts`) todo
  lo que quedó «en proceso» vuelve a la cola de inmediato. En local no: puede haber más de un
  proceso sobre la misma base, y ahí un evento a medias espera los 30 minutos. El botón de
  reintento de `/agente` solo sirve para los que terminaron fallidos.

## Señal de vida

En cada vuelta del reloj el proceso pone al día su fila de `Latido`. Con tres minutos sin
señal, la web lo da por detenido: `/agente` lo dice si hay algo esperando en la cola
(`estadoDeLaCola`, en `lib/eventos.ts`) y `/api/salud` responde `procesoDeFondo: "sin_senal"`.
En una base recién cargada todavía no hay señal (`"sin_datos"`) hasta la primera vuelta.

## Pruebas

Con un agente de mentira, contra los datos de la demo:

```bash
pnpm db:seed
pnpm exec tsx --test worker/cola.test.ts
```
