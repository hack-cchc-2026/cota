# contenido/legal/ — respaldos por confirmar

Esto es para la sesión del **abogado** (`.area` dice `legal`). Si ayudas a otra área, no cambies
nada de esta carpeta: lo que está por confirmar lo resuelve solo el abogado.

## Qué hay que hacer

En `respaldos.json` están los dictámenes y ordinarios de la Dirección del Trabajo que el agente
cita cuando habla de retenciones, jornada, término de contrato y subcontratación. Los juntó el
área de agente y **ningún abogado los ha revisado**. Mientras digan `"estado": "por_confirmar"`,
el agente los cita agregando «Por confirmar con el abogado».

**Al abrir la sesión, si queda alguno en `por_confirmar`, dilo en el primer mensaje**: cuántos
faltan y que se pueden revisar de a uno, unos dos minutos cada uno. Pregunta si empiezan ahora.

## Cómo se revisan

De a uno, en este orden, que es el de la demo:

1. `tope_de_la_retencion`, `cotizaciones_al_dia`, `plazo_fijo_que_sigue`, `carta_de_aviso`
2. `jornada_de_42_horas`, `recuperar_un_permiso`, `diez_horas_al_dia`, `domingos_y_festivos`, `cambiar_lo_pactado`
3. Los demás, en el orden del archivo
4. La lista `sin_respaldo`: temas para los que no se encontró un documento. Pregunta si conoce uno.

Para cada uno muestra el documento con su enlace, lo que dice el resumen, su límite y la
pregunta. Pídele que abra el documento antes de responder. Después pregunta tres cosas:

- ¿El resumen dice lo mismo que el documento?
- ¿Sigue vigente y sirve para una obra de construcción?
- La pregunta propia de ese respaldo.

**La respuesta la da el abogado.** No confirmes por tu cuenta, no supongas un sí y no marques
varios juntos sin que los haya visto uno por uno. Si no está seguro, queda en `por_confirmar`.

## Cómo se anota

| Lo que responde | Qué se cambia en `respaldos.json` |
|---|---|
| Está bien | `"estado": "confirmado"` y `"respuesta": { "fecha": "AAAA-MM-DD", "nota": "lo que dijo" }` |
| Está bien con un cambio | Se corrige `dice`, `limite` o el documento con su enlace, y después lo mismo |
| No sirve o no está vigente | `"estado": "descartado"` y la razón en `respuesta`. El agente deja de citarlo |
| No está seguro | No se cambia nada |

En la nota no van nombres de personas ni datos de casos reales: el repositorio es público.

Confirmar un respaldo no confirma la regla que sostiene. Las reglas están en
`desvinculacion.json` y `jornada.json`, cada una con su `por_confirmar`. Cuando un respaldo
quede confirmado, pregunta también si la regla está bien escrita. Si lo está, pasa su
`por_confirmar` a `false`; si no, corrígela.

No cambies las claves (`clave`, `reglas`) ni borres entradas: el código las usa.

## Al terminar

1. Corre `pnpm test`. Si falla `lib/reglas/respaldos.test.ts`, el archivo quedó mal escrito.
2. Sube como dice la sección 6 de `CLAUDE.md`, en una rama `legal/...`, con un mensaje como
   `datos(legal): el abogado confirma 6 respaldos y descarta 1`.
3. Avisa al grupo qué quedó confirmado, qué cambió y qué falta. Si una respuesta resuelve una
   duda de la sección 15, va también en `contenido/legal/dudas.md`.
