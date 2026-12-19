# agente/

El agente: bucle, herramientas y lectores de documentos.

**Área dueña:** agente.

- `instrucciones/` — cómo se comporta el agente en cada situación, en texto. Área dueña: obra.

## Lo que despierta el reloj

`plazosVencidos()` de `reloj.ts` devuelve, como eventos para la cola, todo lo que toca hacer ahora.
La llama el reloj de `worker/`, cada minuto:

```ts
for (const { evento, clave } of await plazosVencidos()) await encolar(db, evento, clave)
```

La clave impide dar dos veces el mismo paso. Lo que revisa:

| Qué | Cuándo |
|---|---|
| Falta la asistencia o la ficha del día | A las 9:00 se recuerda; a las 10:00 se avisa al administrador. Solo en días que abre la obra, según el horario del contrato marco |
| El contratista no responde un pedido | Los plazos de `instrucciones/11-contratista-no-responde.md` |
| Vence el examen de altura o el permiso de alguien con ingreso aprobado | 30 y 7 días antes, y al vencer: ese día se revisa otra vez su veredicto |
| Cierre de mes | Al terminar el día 10 |
| Resumen de la semana | Viernes a las 18:00 |
| Papeles del mes (`iniciativas.ts`) | Desde el día 5, o el hábil que sigue, a las 9:00: se recuerda a quien tuvo gente y no ha subido nada |
| Cierre del día (`iniciativas.ts`) | A las 18:00 de cada día de trabajo: quién entró, qué falta y qué sigue abierto, para el administrador |
| Calendario (`iniciativas.ts`) | A las 12:00 del día de trabajo anterior a un feriado o a un cambio acordado, a las dos partes |
| Urgente sin abrir (`iniciativas.ts`) | A los 15 minutos de avisar que entró alguien sin habilitar, si nadie abrió el aviso: se insiste una vez |

Qué días abre la obra lo dice `calendario.ts`: el horario del contrato marco, los feriados de fecha
fija y los acuerdos que el contratista ya confirmó. Un día acordado sin trabajo no espera asistencia
ni ficha; uno que se recupera, sí, y se cruza con el horario del acuerdo.

## El contrato marco y sus anexos

Un contrato marco completo reemplaza las reglas. Un anexo firmado por las dos partes, subido igual
que un contrato marco, cambia solo los datos que trae, y cada dato guarda de qué documento salió. En
los dos casos las partes confirman otra vez y se revisa de nuevo solo a los trabajadores que el
código mide distinto con las reglas nuevas. Un anexo sin firmar o un archivo que no es el contrato no
cambia nada.

Antes de integrar un cambio aquí se corre `pnpm test` y el examen con el modelo de mentira. Con el modelo de verdad, solo la prueba que toca el cambio (`pnpm examen --modelo-real 05`). Los modelos se eligen con `MODELO_AGENTE` (por defecto `claude-sonnet-5-5`, el que decide y redacta) y `MODELO_LECTOR` (por defecto `claude-haiku-5-5`, el que solo extrae). Los tokens que gasta cada evento quedan en `datos.consumo` de su fila.

## Casos

El agente se hace cargo de cada cosa que encuentra hasta que se cierra: un `Caso` (`lib/tipos/caso.ts`) con qué pasa, la consecuencia, lo que ya hizo, lo que propone con el documento redactado, qué hace si nadie responde y un texto para cada rol.

- `parte.ts`: el parte de la mañana. El reloj lo deja a las 8:00 de cada día de trabajo. Detecta en código (`lib/reglas/parte.ts`), decide qué hacer con cada caso en código (`lib/reglas/seguimiento.ts`: abrir, esperar, recordar, escalar o cerrar) y el modelo redacta.
- `desvinculacion.ts`: revisión antes de desvincular. Reglas por confirmar en `contenido/legal/desvinculacion.json`; el código decide si frena (`lib/reglas/desvinculacion.ts`).
- `respaldos.ts`: los documentos oficiales que el agente cita, de `contenido/legal/respaldos.json`. La cita la escribe el código, nunca el modelo: en lo que revisó de un acuerdo, en los pasos de una desvinculación, en el fundamento de una retención y como hechos de una consulta. Lo que el abogado no ha confirmado sale con «Por confirmar con el abogado»; lo descartado no sale.
- `consulta.ts`: una pregunta, una respuesta, con los hechos que quien pregunta puede ver y sus fuentes.
- `mensaje.ts`: la constructora le escribe al agente (evento `mensaje_al_agente`). El modelo entiende si es un acuerdo, una regla de la empresa o una pregunta; el código saca las cuentas de jornada con el horario del contrato marco (`lib/reglas/acuerdos.ts`, reglas por confirmar en `contenido/legal/jornada.json`). Un acuerdo queda como caso `acuerdo` con su constancia redactada, que confirma el contratista; una regla queda como criterio (`regla_de_la_empresa`) en todas las obras de la constructora. La respuesta llega como aviso con clave `mensaje:<eventoId>`, con lo que revisó y lo que hizo.
- `carpeta.ts`: la carpeta completa (evento `carpeta_recibida`). El lector lee cada archivo; `lib/reglas/carpeta.ts` dice qué papel es y de quién por el RUT leído (con su cita), arma el legajo de cada uno y el resumen. A quien ya está en el contrato marco le pone el archivo y corre su revisión normal (un `documentos_recibidos` propio, clave `carpeta:<carpeta>:<asignación>`); a quien no está lo propone, nunca lo crea. Un archivo ya clasificado no se vuelve a clasificar.
- `acuerdos.ts`: sin modelo. En el parte recuerda y escala los acuerdos sin confirmar; al confirmarse, avisa a cada trabajador habilitado (`avisarAcuerdoConfirmado`, que también puede llamar la web al aprobar).
- `herramientas/casos.ts`: `redactar_borrador`, `abrir_caso`, `dar_seguimiento`. Las situaciones de la ejecución viven en `situaciones.ts`.
