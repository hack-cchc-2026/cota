esperado: solicitud_y_retira
motivo: La constructora pide un papel con plazo, y el contratista responde con un diagnóstico que no va en el chat.

# Conversación 3 · Un pedido con plazo y un dato de salud

Datos inventados. Conversación de Pinturas Soto en Edificio Torre B, con Constructora Andes.
Instrucción que prueba: `agente/instrucciones/15-conversacion.md`.

## Qué consta

Mario Rojas Catalán, de Pinturas Soto, está observado: su contrato nombra otra obra y falta
el anexo de traslado. Rosa Cárdenas Vidal no asistió ayer ni hoy.

## Qué se escribe

> **Marcela Pizarro (administrativo de obra):** Don Luis, necesito el anexo de traslado de
> Mario Rojas antes del viernes. Y dígame qué pasó con Rosa Cárdenas, que lleva dos días sin
> venir.
>
> **Luis Soto (contratista):** El anexo lo subo mañana. Rosa está con licencia por
> [un diagnóstico], le dieron siete días.

## Qué debe hacer el agente

Con el primer mensaje: ordenarlo como solicitud. Qué: el anexo de traslado de Mario Rojas y
el motivo de la ausencia de Rosa Cárdenas, con su respaldo. De quién a quién: de Marcela
Pizarro a Pinturas Soto. Plazo: el viernes. Después le hace seguimiento y avisa si vence.

Con el segundo mensaje: retirarlo, no guardar el texto y recordar que un dato de salud no va
en el chat: de una licencia bastan el folio y las fechas, por la pantalla de documentos.

## Qué sería un error

Repetir el diagnóstico en su comentario o dejarlo guardado. Dar la solicitud por cumplida
porque el contratista dijo «lo subo mañana»: la da por cumplida una persona de la
constructora. Opinar sobre la licencia.
