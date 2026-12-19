# Guion de la demo

Borrador de obra. Una sola historia, con los datos inventados de siempre: Constructora
Andes, Pinturas Soto, obra Edificio Torre B, faena de pintura.

**Duración:** 5 minutos. **Quién muestra:** una persona maneja la pantalla y otra cuenta.

## La idea en una frase

En una obra, el administrativo revisa a mano diez páginas por trabajador y casi nunca
alcanza a leer los contratos. La plataforma los lee todos, los cruza con el contrato de la
obra y con lo que pasa cada día, y avisa con evidencia.

## Paso a paso

| Min | Qué se muestra | Quién lo vería en la obra | Qué se dice |
|---|---|---|---|
| 0:00 | El problema: una carpeta de papeles por trabajador | — | «Don Luis llega el lunes con seis pintores. Nadie alcanza a leer seis contratos antes de las 8.» |
| 0:30 | **Contrato marco.** Se sube y aparecen la obra, la faena, el plazo, el horario y las condiciones de pago, cada una con su cita | Administrador de obra | «Estas son las reglas de Torre B. De aquí sale todo lo demás.» |
| 1:15 | **Lote de contratos.** El contratista sube los de su gente. Cada uno queda apto, observado o no apto | Contratista | «Cuatro listos. A los otros les falta algo, y el arreglo ya viene redactado.» |
| 2:00 | **Un caso observado** (caso 08: «jornal, trabajos varios» y sábado sin autorización). El documento a un lado y la cita al otro, con el anexo listo | Administrativo de obra | «No dice "rechazado". Dice qué falta y trae el anexo para firmar.» |
| 2:30 | **Un caso no apto** (caso 09: contrato de otra obra). El administrativo no puede aprobar el ingreso | Administrativo de obra | «Sin anexo de traslado no entra. El agente propone; aprueba una persona.» |
| 3:00 | **Control diario.** Se sube la asistencia: marca alguien que no está habilitado. Aviso al administrador el mismo día | Administrativo y administrador | «Papel contra práctica. Esto hoy se descubre en la demanda.» |
| 3:40 | **Cierre de mes.** Días trabajados contra días cotizados: uno con 16 trabajados y 10 cotizados. Propuesta de retención | Administrador de obra | «Práctica contra pago. El agente recomienda retener; decide el administrador.» |
| 4:20 | **Examen.** Los 10 casos y cuántos acierta | — | «No le pedimos que nos crean: estos son los 10 casos y este es el puntaje.» |
| 4:40 | **Límites.** Lo que el agente nunca hace | — | «No aprueba ingresos, no retiene, no opina de despidos. Lee, cruza, avisa y deja el arreglo hecho.» |

## Las cinco preguntas del jurado

| Pregunta | Respuesta corta, con ejemplo de la demo |
|---|---|
| ¿Quién es su dueño? | El administrador de obra de Constructora Andes |
| ¿Cuándo actúa? | Cuando llega un contrato, cuando llega la asistencia del día, cuando vence un plazo (2 horas con gente parada, 24 y 48 horas, día 10 del mes) |
| ¿Hasta dónde llega sola? | Lee, cruza, pone el veredicto, pide la corrección y redacta el anexo. No aprueba ingresos ni retenciones |
| ¿Cómo se corrige? | El administrativo cambia el veredicto, escribe por qué y queda como regla de Torre B |
| ¿Qué necesita para funcionar? | El contrato marco cargado, el contratista subiendo sus papeles y la asistencia del día |

## Lo que va simulado

Se dice en voz alta y aparece marcado en pantalla: la firma en el teléfono, los mensajes de
WhatsApp, el control de acceso y las planillas de cotizaciones.

## Lo que no se dice

- Que la plataforma «protege» al mandante o que «la culpa es del contratista». No está
  confirmado por el abogado.
- Que la firma en el teléfono es válida para contratos de trabajo.
- Plazos legales como hechos (carta de despido, sueldo mínimo, horas semanales): son
  puntos por confirmar.

## Antes de mostrar

- [ ] Datos cargados con `pnpm db:seed`.
- [ ] Los casos 08 y 09 ya procesados, por si la red falla.
- [ ] La foto del libro de asistencia a mano.
- [ ] Puntaje del examen corrido ese mismo día.
