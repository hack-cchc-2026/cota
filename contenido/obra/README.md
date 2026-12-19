# contenido/obra/

Lo que hace que la demo se parezca a una obra real:

- el contrato marco inventado entre la constructora y el contratista;
- el vocabulario de faenas y sus variantes habladas;
- el libro de asistencia y la ficha diaria de ejemplo;
- los casos típicos de error en contratos.

**Área dueña:** obra.

Todos los datos son inventados.

## Qué hay

| Archivo | Qué es |
|---|---|
| `contrato-marco.md` | Contrato entre Constructora Andes y Pinturas Soto para Edificio Torre B |
| `faenas.md` | Oficios que cubren cada faena, con sus variantes |
| `asistencia-ejemplo.md` | Una hoja del libro de asistencia |
| `ficha-diaria-ejemplo.md` | La ficha del mismo día, declarada por el contratista |
| `chat-ejemplo.md` | Una conversación del chat técnico de la obra |
| `calendario-ejemplo.md` | Calendario con feriados y el cambio del 31 de diciembre |
| `situaciones/` | Seis situaciones de obra con la respuesta esperada del agente |

Los contratos de los trabajadores están en `examen/casos/` y el comportamiento del agente
en `agente/instrucciones/`.

## Cuidado al editar

`pnpm db:seed` lee `contrato-marco.md` y los archivos de `examen/casos/` y cita frases
textuales. Si se cambia la redacción de una cláusula del contrato marco o el formato de un
caso (las líneas `esperado:`, `Trabajador:`, la lista de papeles, «La jornada será de…»,
«sueldo base mensual de…»), hay que avisar a plataforma.

## Pendiente de otras áreas

### Chat técnico, calendario e iniciativas (instrucciones 12, 13 y 14)

Ojo: el CLAUDE.md (sección 14) dice que el chat es lo primero que se sacrifica si falta
tiempo, y que las etapas 1, 2 y 3 no se tocan. Esto se construye solo si no las pone en
riesgo. Si no alcanza, los avisos se muestran en las pantallas que ya existen.

> Plataforma: obra escribió cómo se comporta el agente en un chat técnico de la obra
> (`agente/instrucciones/12`, `13` y `14`; ejemplos en `contenido/obra/chat-ejemplo.md` y
> `calendario-ejemplo.md`). Para que funcione haría falta:
> 1. Una pantalla de chat por contratista y obra, con contratista, administrativo,
>    administrador y el agente. Un contratista nunca ve el chat de otro.
> 2. Mensajes con destino (una persona, un rol o todos), tipo (informativo, acción
>    requerida, urgente) y un link a lo que hay que revisar.
> 3. Mensajes directos al administrativo para lo reservado: en el grupal nunca van
>    sueldos, licencias, datos personales ni situación migratoria. Esto tiene que pasar
>    por `lib/permisos/`.
> 4. Una tabla de acuerdos: qué, responsable, fecha y estado.
> 5. Un calendario de la obra: feriados legales cargados solos, días sin trabajo y días
>    recuperados con su horario. El reloj del proceso de fondo tiene que consultarlo para
>    no crear eventos de «sin asistencia» ni de «ausencia de dos días» en esos días.
> 6. Eventos de plazo nuevos: día 5 y día 10 del mes, vencimiento de examen de altura o
>    permiso de trabajo (30 y 7 días antes), cierre del día y resumen semanal.
> Sé que el CLAUDE.md pone el chat como lo primero que se sacrifica. Lo mínimo para la
> demo son 4 mensajes (están en `docs/guion-demo.md`); si no hay pantalla de chat, se
> pueden mostrar como avisos en la bandeja y en las alertas.

> Agente: instrucciones nuevas 12 (chat), 13 (calendario) y 14 (iniciativas), y la 07
> ahora consulta el calendario antes de esperar asistencia. Para que funcione haría falta:
> 1. `enviar_aviso` con destino (persona, rol o todos) y tipo (informativo, acción
>    requerida, urgente), y un candado en código: un aviso a todos no puede llevar
>    sueldos, licencias, datos personales ni situación migratoria.
> 2. Una herramienta para consultar el calendario de la obra y otra para registrar un
>    cambio de día acordado por el administrador (como propuesta, no solo).
> 3. Una herramienta para registrar un acuerdo con responsable y fecha, y su seguimiento.
> 4. Una consulta de «pendientes por trabajador» para responder «¿qué me falta?».
> 5. Tipos de evento nuevos en `lib/tipos/evento.ts` para los disparadores de la 14.
> 6. La regla de jornada tendría que sumar las horas de la semana con el día recuperado.
> Nada de esto es para el Control 2. Corran `pnpm examen` de todos modos: cambió la 07.

Cosas que obra necesita y que no puede hacer sola. Cada una trae el texto para avisar.

**Agente**

Ya resuelto por agente: `pnpm examen`, los campos `jornada`, `forma_pago` y `horario_obra`,
y las reglas de traslado, término, sueldo, jornada y legajo.

Falta, para que el lector del contrato marco llene toda la ficha que describe
`agente/instrucciones/01-contrato-base.md`:

> Agente: el contrato marco creció (anticipo, multas por atraso, obras extraordinarias,
> libro de obra e ITO, calidad, aseo, término anticipado, domicilio). No cambié ninguna
> frase de las que ya estaban ni la numeración de las cláusulas primera a duodécima.
> Revisé `lib/tipos/documento.ts` contra la ficha de la instrucción 01. Ya están partes,
> obra, dirección, faena, fechas, condiciones de pago y horario de la obra. Faltan como
> campo propio en `CAMPOS_DE_MARCO`, cada uno con su página y su cita:
> 1. `alcance_faena`: qué incluye y qué no la faena (cláusula segunda).
> 2. `incluye_precio`: si pone materiales o solo mano de obra (cláusula cuarta).
> 3. `entrega_terreno`: fecha del acta de entrega de terreno (cláusula tercera).
> 4. `monto` y `modalidad`: $186.500.000 más IVA, suma alzada (cláusula cuarta).
> 5. `anticipo`: 10 %, descontado de cada estado de pago (cláusula quinta, número 7).
> 6. `documentos_estado_pago`: F30, F30-1, planillas y nómina, hasta el día 10
>    (cláusula quinta, números 2 y 3).
> 7. `retenciones`: 5 %, cómo se devuelve y cuándo se puede retener (cláusula quinta,
>    números 5 y 6, y cláusula novena, número 4).
> 8. `multas`: 2 UF por trabajador sin ingreso aprobado y 3 UF por día de atraso
>    (cláusula undécima).
> 9. `termino_anticipado`: las causales (cláusula decimoséptima).
> Ninguno se compara con el contrato del trabajador; son para estados de pago,
> retenciones y multas. Si prefieren dejarlos en la lista `condiciones`, díganme.
> Además, dos cosas que pide la 01: que la ficha se lea una sola vez y la confirme una
> persona antes de usarse, y que un anexo del contrato marco actualice la ficha y vuelva a
> revisar solo a los trabajadores afectados. ¿Eso ya está o falta?
> Y por favor corran `pnpm examen`: el examen lee el contrato marco completo y ahora es
> más largo; no pude correrlo desde aquí.

**Plataforma** (sobre el contrato marco)

> Plataforma: agregué cláusulas al contrato marco. Las frases que cita `pnpm db:seed`
> siguen iguales y lo comprobé contra el texto, pero no pude correr el comando. Si falla,
> avísenme.

Casos nuevos 11, 12 y 13 (están en `examen/casos/propuestos/`, fuera del examen):

> Agente: hay tres casos nuevos en `examen/casos/propuestos/`, todos no apto: 11 extranjero
> con RUT provisorio sin permiso de trabajo, 12 menor de 18 años, 13 pintor de fachadas sin
> examen de altura física. No los puse junto a los diez para no bajar el puntaje ni romper
> `pnpm db:seed` antes del Control 2. Para subirlos faltan: fecha de nacimiento y tipo de
> identificación en la ficha del trabajador; reglas de permiso de trabajo, edad mínima y
> examen de altura para faenas en altura; y que el RUT provisorio pase la validación. Las
> reglas están en las instrucciones 04 (bloque B), 05 y 07. Ojo con los datos: el agente
> guarda solo «autorizado para trabajar hasta [fecha]» y «no cumple edad mínima para la
> faena», nunca nacionalidad, situación migratoria ni edad. Y no procesa certificados de
> antecedentes (instrucción 00).

> Plataforma: cuando agente tenga las reglas, los casos 11, 12 y 13 necesitan su receta en
> `prisma/seed.ts` y código para dos papeles nuevos: «Permiso de trabajo vigente» y «Examen
> de altura física vigente». Hasta entonces quedan en `examen/casos/propuestos/`, que la
> carga de datos no lee.

**Legal**

> Legal: tres casos nuevos y una situación para confirmar.
> - Caso 11: extranjero sin permiso de trabajo vigente, no apto. ¿Qué documentos acreditan
>   el permiso, qué vale mientras está en trámite y qué multas tiene el empleador?
> - Caso 12: menor de 18 años en faena de construcción, no apto. ¿Cuál es la norma exacta
>   sobre trabajos peligrosos?
> - Caso 13: pintor de fachadas sin examen de altura física vigente, no apto para la faena.
>   ¿Qué faenas lo exigen y cuánto dura?
> - Certificado de antecedentes: el agente no lo lee, no lo guarda y no decide; lo deja
>   para una persona. ¿Se puede pedir en esta obra y para qué cargos?

Lo anterior, que sigue pendiente:


> 1. Confirmar el veredicto esperado de los 10 casos de `examen/casos/`.
> 2. Responder los puntos [POR CONFIRMAR CON EL ABOGADO] de `agente/instrucciones/`. Los
>    que más pesan en el examen: sueldo mínimo vigente, máximo de horas semanales, si
>    «hasta el término de la obra» vale cuando el contrato nombra la obra, y si el
>    contrato del trabajador puede durar más que el contrato marco.

**Plataforma**

> 1. El evento de «no hay asistencia» está a las 9:00 en el CLAUDE.md (sección 10.1). En
>    obra el plazo para entregar asistencia y ficha es hasta las 10:00: a las 9:00 se
>    recuerda y a las 10:00 se avisa al administrador de obra.
> 2. La tolerancia de horario es de 30 minutos antes de la entrada y 30 después de la salida.
