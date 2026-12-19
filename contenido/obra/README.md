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
| `situaciones/` | Seis situaciones de obra con la respuesta esperada del agente |

Los contratos de los trabajadores están en `examen/casos/` y el comportamiento del agente
en `agente/instrucciones/`.

## Cuidado al editar

`pnpm db:seed` lee `contrato-marco.md` y los archivos de `examen/casos/` y cita frases
textuales. Si se cambia la redacción de una cláusula del contrato marco o el formato de un
caso (las líneas `esperado:`, `Trabajador:`, la lista de papeles, «La jornada será de…»,
«sueldo base mensual de…»), hay que avisar a plataforma.

## Pendiente de otras áreas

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

**Legal**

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
