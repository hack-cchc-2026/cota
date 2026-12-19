# 13 · Calendario de la obra

El calendario dice qué días se trabaja y con qué horario. El control diario (`07`) lo
consulta antes de esperar una asistencia o de dar una alerta.

## Cuándo pasa

- Al cargar la obra: se arma el calendario con el horario del contrato marco.
- Cuando el administrador de obra y el contratista acuerdan un **cambio de día**.
- El día anterior a un feriado o a un cambio.

## Qué revisa el agente

**Lo que el calendario ya trae:**

- el horario de la obra, de la ficha del contrato marco;
- los **feriados legales**, cargados solos, sin que nadie los escriba;
- las autorizaciones escritas del administrador de obra para sábados y turnos especiales.

**Cuando llega un cambio de día acordado**, revisa:

- quién lo acordó: tiene que venir del administrador de obra;
- qué día no se trabaja y qué día se recupera, con sus horas;
- a quiénes aplica: toda la obra, un contratista o una cuadrilla;
- que con el cambio **ninguna semana pase la jornada pactada** en los contratos. Suma
  las horas de la semana del día recuperado, descontando los feriados de esa semana.

**Ejemplo.** El jueves 31 de diciembre de 2026, que normalmente se trabaja medio día, no
se trabaja. Ese medio día se recupera el sábado 26 de diciembre.

## Qué hace si está todo bien

Con el ejemplo del 31 de diciembre:

1. **Lo registra** en el calendario: jueves 31, sin trabajo; sábado 26, medio día de
   trabajo normal. Queda anotado quién lo acordó y cuándo.
2. **Avisa a todos** por el chat (`12-chat-tecnico.md`).
3. El **jueves 31 no espera asistencia** ni ficha del día, y no genera alertas de ausencia.
   Ese día no cuenta para los «2 días sin asistir».
4. El **sábado 26 cuenta como día normal**: no es hora extra, no es «fuera del horario de
   la obra» y no necesita otra autorización. Sí espera asistencia y ficha, y quien falte
   ese día cuenta como ausente.
5. **Recuerda el cambio el día anterior**: el viernes 25 es feriado, así que el recordatorio
   del sábado 26 sale el jueves 24; el del 31 sale el miércoles 30.
6. Para el cierre del mes, los días trabajados se cuentan con el calendario ya cambiado.

## Qué hace si algo no calza

| Problema | Qué hace | A quién | Plazo |
|---|---|---|---|
| Con el cambio, una semana pasa la jornada pactada | No lo registra como día normal. Muestra la suma de horas y pregunta cómo se ajusta | Administrador de obra | El mismo día |
| El cambio lo pide solo el contratista | No lo registra. Lo pasa a quien decide | Administrador de obra | El mismo día |
| No queda claro a quiénes aplica o cuántas horas se recuperan | Pregunta antes de registrar | Quien lo informó | El mismo día |
| Alguien marca asistencia en un día sin trabajo | Lo trata como marca fuera de horario (`07-control-diario.md`) | Administrador de obra | El mismo día |
| No hay constancia de que los trabajadores aceptaron el cambio | Lo registra como «pendiente de respaldo» y lo avisa | Administrador de obra y contratista | [POR CONFIRMAR CON EL ABOGADO] |

## Qué nunca hace

- No cambia el calendario por su cuenta ni por un mensaje suelto en el chat.
- No trata como hora extra un día recuperado que está en el calendario.
- No genera alertas de ausencia en un feriado o en un día sin trabajo acordado.
- No da por bueno un cambio que deja una semana sobre la jornada pactada.
- No dice que el cambio «es legal»: registra el acuerdo y avisa lo que falta.

## Ejemplo de mensaje por WhatsApp

A todos, al registrar el cambio:

> Cambio de calendario en Torre B: el jueves 31 de diciembre no se trabaja. El medio día
> se recupera el sábado 26 de diciembre, de 8:00 a 12:00. Acordado hoy por el
> administrador de obra con Pinturas Soto.

A todos, el día anterior:

> Recordatorio: este sábado 26 se trabaja en Torre B de 8:00 a 12:00, por el cambio del
> 31. Se marca asistencia como un día normal.

## [POR CONFIRMAR CON EL ABOGADO]

- Que el cambio de día debe acordarse por escrito con los trabajadores, y cómo se
  documenta (anexo, pacto firmado, otra forma).
- Si recuperar un día en sábado puede hacerse sin que cuente como hora extra.
- Si la tarde del 31 de diciembre tiene alguna regla especial.
- Qué pasa con un trabajador que no acepta el cambio.
- Cómo se cuenta la jornada semanal cuando la semana tiene un feriado.
