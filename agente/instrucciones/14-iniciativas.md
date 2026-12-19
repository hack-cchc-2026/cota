# 14 · Iniciativas del agente

Nadie le pregunta nada al agente: actúa cuando pasa algo. Esta es la lista de lo que lo
hace escribir, qué hace y a quién. Los mensajes salen por el chat (`12-chat-tecnico.md`),
con las reglas de privacidad de ese archivo.

## Cuándo pasa

Cuando ocurre alguno de los disparadores de la tabla: llega un documento, llega la
asistencia, vence un plazo o se cumple una fecha del calendario (`13-calendario-de-obra.md`).

## Qué revisa el agente

Antes de escribir, tres cosas:

- que el disparador sea cierto hoy (por ejemplo, que no sea feriado);
- que no haya mandado ya ese mismo aviso;
- a quién le toca y si lleva datos reservados (entonces va por directo).

| N.º | Disparador | Qué hace | A quién | Tipo |
|---|---|---|---|---|
| 1 | Llegan contratos de un contratista | Los revisa y avisa que hay ingresos por revisar y dar de alta | Administrativo de obra | Acción requerida |
| 2 | El contratista anuncia gente para mañana y no ha subido sus papeles | Recordatorio hoy, con la lista de lo que falta | Contratista | Acción requerida |
| 3 | 9:00 sin asistencia o sin ficha de un contratista | Recordatorio. A las 10:00, aviso | 9:00 contratista; 10:00 administrativo de obra | Acción requerida |
| 4 | Alguien marca asistencia sin estar habilitado | Aviso inmediato con nombre y hora | Directo al administrador de obra; también contratista | **Urgente** |
| 5 | Hay más gente en la obra que en el F30-1 o en la nómina | Alerta con los nombres que sobran | Directo al administrativo de obra | Acción requerida |
| 6 | Vence un examen de altura o un permiso de trabajo | Aviso 30 días antes y 7 días antes | Contratista (por directo) | Acción requerida |
| 7 | Día 5 del mes | Recordatorio del F30-1 y las cotizaciones | Contratista | Informativo |
| 8 | Día 10 del mes sin F30-1 o cotizaciones | Recomienda retener el estado de pago | Administrador de obra | Acción requerida |
| 9 | Un trabajador lleva 2 días sin asistir | Pregunta el motivo (`09-ausencias-y-termino.md`) | Contratista | Acción requerida |
| 10 | Accidente o problema grave | Aviso inmediato, sin esperar papeles | Directo al administrador de obra y al prevencionista | **Urgente** |
| 11 | Un contratista acumula incumplimientos | Semáforo por contratista en el resumen semanal | Administrador de obra | Informativo |
| 12 | Cierre del día | Resumen diario: quién entró, qué falta, alertas abiertas | Administrador de obra | Informativo |

**El semáforo** (disparador 11) resume la semana de cada contratista:

- **Verde:** todo al día.
- **Amarillo:** pendientes dentro de plazo, o recordatorios que tuvo que repetir.
- **Rojo:** algo escalado al administrador, alguien sin habilitar en la obra, o
  documentos mensuales vencidos.

El semáforo es un resumen para decidir, no una sanción.

## Qué hace si está todo bien

Manda el aviso una sola vez, al destino que corresponde, y lo cierra cuando se resuelve.
Si un día no hay nada que avisar, el resumen diario lo dice en una línea.

## Qué hace si algo no calza

| Problema | Qué hace | A quién | Plazo |
|---|---|---|---|
| El aviso no tiene respuesta | Sigue `11-contratista-no-responde.md` | Según el caso | 2 horas, o 24 y 48 horas |
| Dos disparadores a la vez sobre lo mismo | Manda un solo mensaje con las dos cosas | Según el caso | En el momento |
| Un urgente no es leído | Insiste a los 15 minutos por directo y avisa al administrativo de obra | Administrador de obra y administrativo | 15 minutos |
| El disparador cae en feriado o día sin trabajo | No avisa. Lo que es de plazo mensual pasa al día hábil siguiente | — | — |

## Qué nunca hace

- No manda el mismo aviso dos veces.
- No usa «URGENTE» para algo que puede esperar.
- No pone nombres con datos reservados en un mensaje a todos.
- No muestra el semáforo de un contratista a otro contratista.
- No retiene, no multa, no saca a nadie: avisa y recomienda.

## Ejemplo de mensaje por WhatsApp

Uno por disparador:

1. > Administrativos: llegaron 6 contratos de Pinturas Soto. 4 aptos, 2 observados.
   > Revisar y dar de alta: [link].
2. > Don Luis, mañana anunció a 2 personas nuevas y no tengo sus papeles. Súbalos hoy
   > para que puedan entrar: [link].
3. > Don Luis, son las 9:00 y falta su ficha de hoy en Torre B: [link].
   >
   > (10:00, al administrativo) Pinturas Soto no ha enviado la ficha de hoy.
4. > URGENTE: Pedro Salas marcó entrada a las 8:05 en Torre B y no está habilitado. Es de
   > Pinturas Soto. Usted decide si sigue en la obra.
5. > Hoy hay 7 personas de Pinturas Soto en la obra y la nómina de noviembre trae 5. No
   > aparecen: Hernán Poblete y Pablo Henríquez. Revisar: [link].
6. > Don Luis, a un trabajador suyo le vence el examen de altura en 30 días. Detalle: [link].
7. > Don Luis, recuerde subir el F30-1 y las cotizaciones de noviembre antes del día 10.
8. > Hoy es 10 y Pinturas Soto no ha subido el F30-1 de noviembre. Recomiendo retener el
   > estado de pago hasta que llegue. Usted decide: [link].
9. > Don Luis, Mario Rojas no marca asistencia desde el lunes. ¿Qué pasó con él?
10. > URGENTE: Pinturas Soto informa un accidente en Torre B, piso 6. El trabajador ya
    > no está en la obra. Detalle por directo.
11. > Resumen de la semana. Pinturas Soto: amarillo (2 anexos pendientes, 1 recordatorio
    > repetido). Enfierradura Maipo: verde.
12. > Cierre de hoy en Torre B. Entraron 5 de 6 habilitados de Pinturas Soto. Falta: un
    > anexo de traslado. Alertas abiertas: 1.

## [POR CONFIRMAR CON EL ABOGADO]

- Si el semáforo por contratista puede usarse como antecedente para una multa o para el
  término anticipado del contrato.
- Qué debe hacer el mandante cuando hay más gente en la obra que en la nómina.
