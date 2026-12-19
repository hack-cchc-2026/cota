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
| `chat-mensajes.json` | Los mensajes del agente en el chat, como datos: disparador, destino, tipo, texto, link y si es reservado |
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

### Chat técnico: qué falta para conectarlo de verdad (para después del Hack)

Hoy hay dos cosas. En la plataforma, un chat de solo lectura (`app/_ui/Chat.tsx`,
`lib/avisos/chat.ts`, `app/api/chat/`): muestra los avisos que el agente ya guarda, queda
siempre abierto a la derecha y avisa en el título de la pestaña cuando llega algo nuevo.
No cambió el modelo de datos. Y la maqueta suelta, `docs/maqueta-chat/index.html`, que
muestra el chat completo con mensajes simulados; sus mensajes están como datos en
`chat-mensajes.json`.

Lo que ya existe en el código, por lo que se alcanzó a leer (no se revisó todo): los
avisos del agente (`Aviso`), los plazos `sin_asistencia`, `sin_ficha`, `papel_por_vencer`,
`papeles_del_mes`, `cierre_del_dia`, `calendario` y `urgente_sin_leer`, el resumen semanal,
los feriados de fecha fija y los cambios de día acordados.

Lo que falta, por área:

**Plataforma**

- **Pantalla:** una vista de chat por contratista y obra, con sus cuatro participantes.
  Hoy los avisos se ven en otras pantallas, no como conversación.
- **Siempre abierto:** el chat queda abierto al lado de la página de la obra, sin tener
  que ir a buscarlo. En teléfono ocupa la pantalla y se puede bajar para ver la obra.
- **Alerta en la pestaña:** cuando llega un mensaje y la persona está en otra pestaña, el
  título de la pestaña y su ícono muestran cuántos mensajes nuevos hay. Se borra al
  volver. La maqueta muestra las dos cosas.
- **Destino:** un aviso va hoy a una empresa o a un trabajador. Falta dirigirlo a una
  persona o a un rol (administrativo, administrador).
- **Tipo de mensaje:** falta informativo, acción requerida y urgente. `TipoAviso` dice en
  qué paso va el pedido (aviso, recordatorio, escalamiento), que es otra cosa.
- **Permisos:** una marca de «reservado» que `lib/permisos/` respete: lo reservado solo
  lo ve su destinatario directo, y nunca aparece en el chat grupal.
- **Acuerdos:** guardar qué se acordó, responsable, fecha y estado, a la vista de todos.
- **Calendario:** una pantalla para verlo y para que el administrador de obra registre un
  cambio de día. Faltan los feriados que cambian cada año.
- **Link:** cada mensaje de acción requerida con la ruta exacta a lo que hay que revisar.
- **Envío real:** hoy el envío es simulado; falta la salida por WhatsApp o correo.

**Agente**

- Que `enviar_aviso` lleve destino, tipo y la marca de reservado, con un candado en
  código: un mensaje a todos no puede llevar sueldos, licencias, datos personales ni
  situación migratoria.
- Eventos que no se encontraron: el contratista anuncia gente para mañana, un accidente
  informado, la pregunta «¿qué me falta?» y un acuerdo tomado en el chat.
- Seguimiento de acuerdos: preguntar al responsable el día acordado y cerrarlo.
- Responder «¿qué me falta?» con los pendientes por trabajador.
- El semáforo por contratista dentro del resumen semanal.

**Legal**

- Si un acuerdo tomado en el chat obliga a las partes o tiene que ir al libro de obra.
- Cómo se documenta que los trabajadores aceptaron un cambio de día.
- Qué datos de un trabajador puede ver el mandante en un mensaje directo, y cuánto
  tiempo se guardan los mensajes.

**Obra**

- Probar el chat real con un contratista y un administrativo, y ajustar los textos de
  `chat-mensajes.json` con lo que no se entienda.
- Mantener iguales los textos de la maqueta y los del JSON: la maqueta los lleva copiados
  dentro, porque un archivo abierto desde el computador no puede leer otro archivo.

Aviso corto para el grupo:

> Plataforma y agente: dejé una maqueta del chat en `docs/maqueta-chat/index.html` (un
> archivo suelto, no toca la app ni la base) y los mensajes como datos en
> `contenido/obra/chat-mensajes.json`. No modifiqué nada de `lib/`, `prisma/` ni `app/`.
> En `contenido/obra/README.md` está la lista de lo que faltaría para conectarlo de
> verdad, para después del Hack. Lo principal: destino por persona o rol, tipo de mensaje
> (informativo, acción requerida, urgente) y una marca de «reservado» que respete
> `lib/permisos/`.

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
