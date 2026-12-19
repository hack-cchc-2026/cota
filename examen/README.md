# examen/

Lote de prueba del agente y el comando que lo corre.

**Área dueña:** agente.

- `fichas/` — fichas ya leídas (el contrato marco de la demo) para las pruebas que no gastan el modelo.
- `casos/` — los contratos inventados, cada uno con su veredicto esperado. Los casos los escribe obra; el veredicto esperado lo confirma legal.

## Cómo se corre

```
pnpm examen          # todos los casos, con el modelo de mentira (no gasta)
pnpm examen --modelo-real 05       # un caso con el modelo de verdad
pnpm examen --modelo-real parte    # una prueba con nombre, con el modelo de verdad
pnpm examen 05 08    # solo esos
pnpm examen asistencia   # el control diario
pnpm examen cierre       # el cierre de mes
pnpm examen plazos       # el contratista no responde
pnpm examen marco        # el contrato marco, sus anexos y lo que despierta el reloj
pnpm examen propuestos   # los casos que todavía no cuentan para el puntaje
pnpm examen parte        # el parte de la mañana, el seguimiento y el aprendizaje (parte seguimiento, parte aprende)
pnpm examen desvinculacion   # la revisión antes de desvincular
pnpm examen carpeta          # la carpeta completa: 42 archivos mezclados de diez pintores
pnpm examen mensaje          # la constructora le cuenta un acuerdo y una regla al agente
pnpm examen iniciativas      # lo que el agente hace sin que nadie se lo pida
pnpm examen ingreso      # un trabajador nuevo: contrato redactado, esperas avisadas e ingreso por aprobar; no llama al modelo
pnpm examen ausencias    # unas vacaciones y una licencia de principio a fin: firma, regreso y qué ve cada uno; no llama al modelo
pnpm examen consulta     # preguntas acotadas sobre un caso o lo propio
pnpm examen ciclo        # un caso hasta cerrarlo: firma que no llega, recordatorio, escalamiento y cierre al comprobar la firma
```

Necesita `ANTHROPIC_API_KEY` y `DATABASE_URL` en `.env`, con la base al día. Los eventos del examen se crean ya tomados para que un `pnpm worker` corriendo contra la misma base no se los lleve; aun así, las situaciones que prueban la cola dejan eventos pendientes a propósito: lo más seguro es detener el proceso de fondo mientras corre el examen. Crea una obra de prueba, corre cada caso y borra lo que creó. Sin `--modelo-real` no se llama a la API: lo que no necesita el modelo se comprueba igual y lo demás falla sin gastar. Con `--modelo-real` va una sola prueba a la vez. Termina con error si algún caso falla.

Al agente le llegan solo los documentos del caso, como texto: el examen no mide la lectura de fotos ni de PDF. El caso dice qué papeles del legajo hay y si están firmados, pero no trae su texto; `casos.ts` arma uno mínimo.

El control diario usa la situación 01 de `contenido/obra/situaciones/` y la hoja y la ficha de ejemplo, más una hoja inventada con dos contratistas. No mide un veredicto: revisa qué encuentra el agente, a quién le avisa y que a un contratista no le nombre gente de otro.

El cierre de mes usa los días de la situación 02 en tres momentos: llegan los papeles, vence el plazo y llega la planilla corregida. Agrega papeles fuera de plazo sin montos y un F30-1 de otro mes, y uno que declara una deuda aunque los días calcen. Los montos son inventados. Revisa los hallazgos, los mensajes y que la retención quede solo propuesta, con el monto que corresponde.

El contrato marco se prueba completo, sin firma ni horario, con un archivo equivocado y con un anexo inventado que corre el inicio. El reloj se adelanta para revisar la asistencia y la ficha que no llegan, un examen de altura que vence y el cierre del día 10.

Los plazos usan la situación 06 con los papeles del caso 09, y la planilla de la situación 02. Adelantan el reloj para revisar que se recuerde y se escale a la hora que corresponde, una sola vez, y que no salga nada si el contratista respondió. Incluyen una deuda declarada en el F30-1: se le recuerda al contratista, sin la cifra.

El parte de la mañana usa tres pintores con el contrato ya leído que vence en 5 días: revisa que queden tres casos con su anexo de prórroga y su propuesta, que el día siguiente no los duplique, que al vencer el plazo se recuerde y después se escale una sola vez, que un anexo que llega cierre su caso solo, y que una propuesta rechazada con motivo vuelva con el criterio aplicado y dicho.

Las iniciativas adelantan el reloj para revisar el recordatorio del día 5, el cierre del día a las 18:00, la víspera de un feriado y de un cambio acordado, y la insistencia a los 15 minutos por un urgente sin abrir: que salgan a su hora, a quien corresponde y una sola vez. El acuerdo es el de `contenido/obra/calendario-ejemplo.md`.

La desvinculación prueba un pintor con cotizaciones de noviembre pendientes (frena, deja la carta y no propone firmar) y uno al día con la fecha del contrato (no ve impedimentos y dice qué no pudo revisar). En ningún texto puede decir que algo es legal.
